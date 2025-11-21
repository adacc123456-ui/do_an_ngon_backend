/* eslint-disable no-console */
require("dotenv").config();

const { MongoClient, ObjectId } = require("mongodb");

const CATEGORY_DEFINITIONS = [
  { key: "com", name: "Cơm" },
  { key: "bun-pho-chao", name: "Bún - Phở - Cháo" },
  { key: "hai-san", name: "Hải sản" },
  { key: "coffee", name: "Coffee" },
  { key: "do-an-nhe", name: "Đồ ăn nhẹ" },
  { key: "do-an-nhanh", name: "Đồ ăn nhanh" }
];

const CATEGORY_KEYWORDS = {
  com: [/cơm/i, /rice/i, /broken rice/i],
  "bun-pho-chao": [/bún/i, /phở/i, /pho/i, /cháo/i, /chao/i, /noodle/i],
  "hai-san": [
    /hải sản/i,
    /seafood/i,
    /tôm/i,
    /tom/i,
    /cá/i,
    /ca /i,
    /mực/i,
    /octopus/i,
    /squid/i,
    /crab/i
  ],
  coffee: [/cà phê/i, /ca phe/i, /coffee/i, /latte/i, /cappuccino/i, /espresso/i],
  "do-an-nhe": [
    /salad/i,
    /gỏi/i,
    /goi/i,
    /chè/i,
    /che /i,
    /dessert/i,
    /kem/i,
    /ice cream/i,
    /snack/i
  ],
  "do-an-nhanh": [
    /pizza/i,
    /burger/i,
    /sandwich/i,
    /gà rán/i,
    /ga ran/i,
    /fried chicken/i,
    /tokbokki/i,
    /khoai tây chiên/i,
    /fast/i,
    /combo/i,
    /mì ý/i,
    /spaghetti/i
  ]
};

const DEFAULT_CATEGORY_KEY = "do-an-nhanh";

const categoryMap = new Map(
  CATEGORY_DEFINITIONS.map((category) => [category.key, category])
);

const determineCategory = (menuItem) => {
  const source =
    `${menuItem.name || ""} ${menuItem.description || ""}`.toLowerCase();

  for (const [key, patterns] of Object.entries(CATEGORY_KEYWORDS)) {
    if (patterns.some((pattern) => pattern.test(source))) {
      return key;
    }
  }

  if (menuItem.tags?.length) {
    for (const tag of menuItem.tags) {
      const normalizedTag = tag.toLowerCase();
      const matchedCategory =
        CATEGORY_DEFINITIONS.find(
          (category) =>
            category.key.toLowerCase() === normalizedTag ||
            category.name.toLowerCase() === normalizedTag
        ) || null;
      if (matchedCategory) {
        return matchedCategory.key;
      }
    }
  }

  return DEFAULT_CATEGORY_KEY;
};

const normalizeTags = (tags = [], categoryKey, categoryName) => {
  const set = new Set((tags || []).filter((tag) => !!tag));
  set.add(categoryKey);
  set.add(categoryName);
  return Array.from(set);
};

const buildRestaurantCategoriesPayload = (categoryKeys) => {
  const uniqueKeys = Array.from(new Set(categoryKeys));
  const orderedKeys = CATEGORY_DEFINITIONS.map((category) => category.key).filter(
    (key) => uniqueKeys.includes(key)
  );
  return orderedKeys.map((key, index) => ({
    key,
    name: categoryMap.get(key).name,
    position: index
  }));
};

const main = async () => {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DATABASE_NAME;

  if (!uri || !dbName) {
    console.error("Vui lòng cấu hình MONGODB_URI và DATABASE_NAME trong .env");
    process.exit(1);
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const menuItemsCollection = db.collection("menuItems");
    const restaurantsCollection = db.collection("restaurants");

    console.log("Chuẩn hóa danh mục menuItems...");

    const restaurantCategoryMap = new Map();

    const cursor = menuItemsCollection.find({});
    // eslint-disable-next-line no-await-in-loop
    while (await cursor.hasNext()) {
      const item = await cursor.next();
      const newCategoryKey = determineCategory(item);
      const categoryDefinition =
        categoryMap.get(newCategoryKey) || categoryMap.get(DEFAULT_CATEGORY_KEY);
      const normalizedTags = normalizeTags(
        item.tags || [],
        categoryDefinition.key,
        categoryDefinition.name
      );

      // eslint-disable-next-line no-await-in-loop
      await menuItemsCollection.updateOne(
        { _id: item._id },
        {
          $set: {
            category: categoryDefinition.name,
            tags: normalizedTags
          }
        }
      );

      const restaurantId = item.restaurantId?.toString();
      if (restaurantId) {
        if (!restaurantCategoryMap.has(restaurantId)) {
          restaurantCategoryMap.set(restaurantId, new Set());
        }
        restaurantCategoryMap.get(restaurantId).add(categoryDefinition.key);
      }
    }

    console.log("Cập nhật danh mục cho restaurants...");
    for (const [restaurantId, categoryKeys] of restaurantCategoryMap) {
      const payload = buildRestaurantCategoriesPayload(Array.from(categoryKeys));
      // eslint-disable-next-line no-await-in-loop
      await restaurantsCollection.updateOne(
        { _id: new ObjectId(restaurantId) },
        {
          $set: {
            categories: payload
          }
        }
      );
    }

    console.log("Hoàn tất chuẩn hóa danh mục món ăn và nhà hàng.");
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    await client.close();
  }
};

main();

