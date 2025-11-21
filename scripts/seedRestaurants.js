/* eslint-disable no-console */
require("dotenv").config();
const { MongoClient, ObjectId } = require("mongodb");
const faker = require("@faker-js/faker").fakerVI || require("@faker-js/faker").faker;

const RESTAURANT_COUNT = 50;
const MENU_ITEMS_PER_RESTAURANT = 10;

const CUISINES = [
  "Việt Nam",
  "Trung Hoa",
  "Nhật Bản",
  "Hàn Quốc",
  "Âu Mỹ",
  "Đồ chay",
  "Đồ nướng",
  "Hải sản",
  "Ăn vặt",
  "Đồ uống"
];

const TAGS = [
  "Mở cửa 24/7",
  "Giao nhanh",
  "Gia đình",
  "Tiệc tùng",
  "Ăn kiêng",
  "Healthy",
  "Take-away",
  "Combo ưu đãi"
];

const MENU_CATEGORIES = [
  { key: "com", name: "Cơm" },
  { key: "bun-pho-chao", name: "Bún - Phở - Cháo" },
  { key: "hai-san", name: "Hải sản" },
  { key: "coffee", name: "Coffee" },
  { key: "do-an-nhe", name: "Đồ ăn nhẹ" },
  { key: "do-an-nhanh", name: "Đồ ăn nhanh" }
];

const MENU_ITEM_NAMES = [
  "Cơm tấm sườn bì chả",
  "Phở bò tái chín",
  "Bún thịt nướng",
  "Gỏi cuốn tôm thịt",
  "Bánh mì đặc biệt",
  "Lẩu Thái hải sản",
  "Pizza hải sản",
  "Mì Ý sốt bò bằm",
  "Burger phô mai",
  "Salad cá hồi",
  "Sushi cá ngừ",
  "Tokbokki phô mai",
  "Gà rán giòn",
  "Trà sữa trân châu",
  "Sinh tố xoài",
  "Cà phê muối",
  "Kem matcha",
  "Chè khúc bạch",
  "Bò lúc lắc",
  "Sườn nướng BBQ"
];

const randomBetween = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const slugify = (text) =>
  text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

const createRestaurant = (index) => {
  const name = `${faker.company.name()} ${faker.helpers.arrayElement([
    "Quán",
    "Nhà hàng",
    "Bistro",
    "Kitchen",
    "Garden"
  ])}`;
  const slug = `${slugify(name)}-${index + 1}`;
  const cuisineTypes = faker.helpers.arrayElements(CUISINES, randomBetween(1, 3));
  const rating = Number((Math.random() * 2 + 3.5).toFixed(1));
  const district = faker.location.city();
  const city = "TP. Hồ Chí Minh";

  return {
    _id: new ObjectId(),
    name,
    slug,
    description: faker.lorem.sentences(2),
    headline: faker.company.catchPhrase(),
    heroImage: `https://picsum.photos/seed/restaurant-${index}/800/400`,
    bannerImage: `https://picsum.photos/seed/restaurant-banner-${index}/1200/400`,
    phone: faker.phone.number("0#########"),
    email: faker.internet.email(),
    website: faker.internet.url(),
    cuisineTypes,
    tags: faker.helpers.arrayElements(TAGS, randomBetween(2, 4)),
    priceLevel: randomBetween(1, 4),
    averagePrice: randomBetween(40000, 150000),
    rating: {
      average: rating,
      totalReviews: randomBetween(20, 500)
    },
    address: {
      street: faker.location.streetAddress(),
      ward: faker.location.secondaryAddress(),
      district,
      city,
      locationHint: faker.location.nearbyGPSCoordinate().join(", ")
    },
    delivery: {
      baseFee: randomBetween(15000, 30000),
      distanceThresholdKm: 5,
      feePerExtraKm: 5000,
      estimatedTime: { min: 20, max: 45 },
      distanceKm: null
    },
    openingHours: [
      { day: "Thứ 2 - Thứ 6", open: "09:00", close: "22:00" },
      { day: "Thứ 7 - Chủ nhật", open: "08:30", close: "23:00" }
    ],
    highlights: faker.helpers.arrayElements(
      [
        "Miễn phí giao hàng trong 3km",
        "Giảm 20% đơn đầu tiên",
        "Combo nhóm 4 người",
        "Nguyên liệu hữu cơ",
        "Quán sạch sẽ, rộng rãi"
      ],
      randomBetween(2, 3)
    ),
    categories: faker.helpers
      .arrayElements(MENU_CATEGORIES, randomBetween(2, MENU_CATEGORIES.length))
      .map((category, idx) => ({
        key: category.key,
        name: category.name,
        position: idx
      })),
    social: {
      facebook: `https://facebook.com/${slug}`,
      instagram: `https://instagram.com/${slug}`,
      tiktok: `https://tiktok.com/@${slug}`
    },
    metrics: {
      popularityScore: randomBetween(50, 500),
      totalOrders: randomBetween(200, 5000),
      totalFavorites: randomBetween(50, 800),
      totalViews: randomBetween(500, 10000)
    },
    status: "active",
    isFeatured: Math.random() > 0.7,
    createdAt: new Date(),
    updatedAt: new Date()
  };
};

const createMenuItemsForRestaurant = (restaurant) => {
  const cuisineLabel =
    restaurant.cuisineTypes[0] || faker.helpers.arrayElement(CUISINES);
  const availableCategories =
    restaurant.categories && restaurant.categories.length
      ? restaurant.categories
      : MENU_CATEGORIES.map((category, index) => ({
          key: category.key,
          name: category.name,
          position: index
        }));

  return Array.from({ length: MENU_ITEMS_PER_RESTAURANT }, (_, idx) => {
    const baseName = faker.helpers.arrayElement(MENU_ITEM_NAMES);
    const name = `${baseName} ${idx + 1}`;
    const slug = `${slugify(name)}-${restaurant.slug}`;
    const price = randomBetween(30000, 250000);
    const category = availableCategories[idx % availableCategories.length];
    return {
      restaurantId: restaurant._id,
      name,
      slug,
      description: faker.lorem.sentences(2),
      category: category.name,
      price,
      currency: "VND",
      isAvailable: Math.random() > 0.05,
      imageUrl: `https://picsum.photos/seed/${slug}/600/400`,
      tags: [
        category.key,
        cuisineLabel,
        faker.helpers.arrayElement(["signature", "best-seller", "new"])
      ],
      spiceLevel: faker.helpers.arrayElement(["light", "medium", "spicy"]),
      calories: randomBetween(200, 900),
      options: [
        {
          name: "Thêm topping",
          choices: [
            { name: "Trứng ốp la", price: 8000 },
            { name: "Phô mai", price: 10000 },
            { name: "Chả lụa", price: 12000 }
          ]
        }
      ],
      addons: [
        { name: "Nước ngọt", price: 12000 },
        { name: "Canh rong biển", price: 15000 }
      ],
      rating: {
        average: Number((Math.random() * 1.5 + 3.5).toFixed(1)),
        totalReviews: randomBetween(5, 200)
      },
      metrics: {
        totalOrders: randomBetween(20, 800),
        totalFavorites: randomBetween(10, 200)
      },
      position: idx,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  });
};

const seedData = () => {
  const restaurants = Array.from({ length: RESTAURANT_COUNT }, (_, idx) =>
    createRestaurant(idx)
  );
  const menuItems = restaurants.flatMap((restaurant) =>
    createMenuItemsForRestaurant(restaurant)
  );

  return { restaurants, menuItems };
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
    const { restaurants, menuItems } = seedData();

    console.log(`Seeding ${restaurants.length} restaurants...`);
    await db.collection("restaurants").insertMany(restaurants);
    console.log("Restaurants inserted.");

    console.log(`Seeding ${menuItems.length} menu items...`);
    await db.collection("menuItems").insertMany(menuItems);
    console.log("Menu items inserted.");

    console.log("Done! Bạn có thể kiểm tra dữ liệu trên MongoDB Atlas.");
  } catch (error) {
    console.error("Seed failed:", error);
  } finally {
    await client.close();
  }
};

main();

