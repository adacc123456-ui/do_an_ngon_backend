import { GET_DB } from "~/config/mongodb";
import { ObjectId } from "mongodb";
import { MENU_CATEGORIES } from "~/utils/constants";

const MENU_ITEMS_COLLECTION = "menuItems";

const buildCollection = () => GET_DB().collection(MENU_ITEMS_COLLECTION);

const findCategoryMetadata = (value) => {
  if (!value) return null;
  const lower = value.toLowerCase();
  return (
    MENU_CATEGORIES.find(
      (category) =>
        category.key.toLowerCase() === lower || category.name.toLowerCase() === lower
    ) || null
  );
};

const createMenuItem = async (payload) => {
  const now = new Date();
  const document = {
    restaurantId: new ObjectId(String(payload.restaurantId)),
    name: payload.name,
    slug: payload.slug,
    description: payload.description || "",
    category: payload.category || "",
    price: Number(payload.price) || 0,
    currency: payload.currency || "VND",
    isAvailable: payload.isAvailable ?? true,
    imageUrl: payload.imageUrl || "",
    tags: payload.tags || [],
    spiceLevel: payload.spiceLevel || "normal",
    calories: payload.calories || null,
    options: payload.options || [],
    addons: payload.addons || [],
    rating: {
      average: payload.rating?.average || 0,
      totalReviews: payload.rating?.totalReviews || 0
    },
    metrics: {
      totalOrders: payload.metrics?.totalOrders || 0,
      totalFavorites: payload.metrics?.totalFavorites || 0
    },
    position: payload.position || 0,
    createdAt: now,
    updatedAt: now
  };

  const result = await buildCollection().insertOne(document);
  return { _id: result.insertedId, ...document };
};

const findById = async (id) => {
  return buildCollection().findOne({ _id: new ObjectId(String(id)) });
};

const findByIds = async (ids = []) => {
  if (!ids.length) return [];
  const objectIds = ids.map((id) => new ObjectId(String(id)));
  return buildCollection()
    .find({ _id: { $in: objectIds } })
    .toArray();
};

const listByRestaurant = async (restaurantId, filters = {}) => {
  const query = {
    restaurantId: new ObjectId(String(restaurantId))
  };

  if (filters.category) {
    const categoryMetadata = findCategoryMetadata(filters.category);
    query.category = categoryMetadata ? categoryMetadata.name : filters.category;
  }

  if (filters.availableOnly) {
    query.isAvailable = true;
  }

  if (filters.search) {
    const regex = new RegExp(filters.search.trim(), "i");
    query.$or = [{ name: regex }, { description: regex }, { tags: { $in: [regex] } }];
  }

  const sort = {};
  if (filters.sortBy === "price") {
    sort.price = filters.sortOrder === "desc" ? -1 : 1;
  } else if (filters.sortBy === "rating") {
    sort["rating.average"] = filters.sortOrder === "asc" ? 1 : -1;
  } else {
    sort.position = 1;
    sort.createdAt = -1;
  }

  return buildCollection().find(query).sort(sort).toArray();
};

const searchMenuItems = async (filters = {}) => {
  const {
    search,
    restaurantIds,
    category,
    priceMin,
    priceMax,
    tags,
    isAvailable,
    sortBy = "popularity",
    sortOrder,
    limit = 20,
    skip = 0
  } = filters;

  const query = {};

  if (search) {
    const regex = new RegExp(search.trim(), "i");
    query.$or = [{ name: regex }, { description: regex }, { tags: { $in: [regex] } }];
  }

  if (restaurantIds?.length) {
    query.restaurantId = {
      $in: restaurantIds.map((id) => new ObjectId(String(id)))
    };
  }

  // Chỉ hiển thị menu items từ restaurants đang nhận đơn
  // Cần join với restaurants collection để filter
  // Tạm thời để logic này ở service layer

  if (category) {
    const categoryMetadata = findCategoryMetadata(category);
    query.category = categoryMetadata ? categoryMetadata.name : category;
  }

  if (priceMin !== undefined || priceMax !== undefined) {
    query.price = {};
    if (priceMin !== undefined) query.price.$gte = Number(priceMin);
    if (priceMax !== undefined) query.price.$lte = Number(priceMax);
  }

  if (tags?.length) {
    query.tags = { $in: tags };
  }

  if (isAvailable !== undefined) {
    query.isAvailable = Boolean(isAvailable);
  }

  const sort = {};
  switch (sortBy) {
  case "price":
    sort.price = sortOrder === "desc" ? -1 : 1;
    break;
  case "rating":
    sort["rating.average"] = sortOrder === "asc" ? 1 : -1;
    break;
  case "popularity":
  default:
    sort["metrics.totalOrders"] = sortOrder === "asc" ? 1 : -1;
    sort.createdAt = -1;
    break;
  }

  const cursor = buildCollection()
    .find(query)
    .sort(sort)
    .skip(Number(skip) || 0)
    .limit(Math.min(Number(limit) || 20, 100));

  const [items, total] = await Promise.all([
    cursor.toArray(),
    buildCollection().countDocuments(query)
  ]);

  return { items, total };
};

const updateRating = async (menuItemId, ratingValue) => {
  const menuItem = await findById(menuItemId);
  if (!menuItem) return null;

  const currentAverage = menuItem.rating?.average || 0;
  const currentCount = menuItem.rating?.totalReviews || 0;

  const newCount = currentCount + 1;
  const newAverage =
    Math.round(((currentAverage * currentCount + ratingValue) / newCount) * 10) /
    10;

  await buildCollection().updateOne(
    { _id: new ObjectId(String(menuItemId)) },
    {
      $set: {
        "rating.average": newAverage,
        updatedAt: new Date()
      },
      $inc: {
        "rating.totalReviews": 1
      }
    }
  );

  return { average: newAverage, totalReviews: newCount };
};

const incrementOrderMetrics = async (menuItemIds = []) => {
  if (!menuItemIds.length) return null;
  const objectIds = menuItemIds.map((id) => new ObjectId(String(id)));

  return buildCollection().updateMany(
    { _id: { $in: objectIds } },
    {
      $inc: {
        "metrics.totalOrders": 1
      },
      $set: {
        updatedAt: new Date()
      }
    }
  );
};

const updateMenuItem = async (menuItemId, payload) => {
  const now = new Date();
  const updateFields = {
    updatedAt: now
  };

  if (payload.name !== undefined) updateFields.name = payload.name;
  if (payload.slug !== undefined) updateFields.slug = payload.slug;
  if (payload.description !== undefined) updateFields.description = payload.description;
  if (payload.category !== undefined) updateFields.category = payload.category;
  if (payload.price !== undefined) updateFields.price = Number(payload.price);
  if (payload.currency !== undefined) updateFields.currency = payload.currency;
  if (payload.isAvailable !== undefined) updateFields.isAvailable = Boolean(payload.isAvailable);
  if (payload.imageUrl !== undefined) updateFields.imageUrl = payload.imageUrl;
  if (payload.tags !== undefined) updateFields.tags = payload.tags;
  if (payload.spiceLevel !== undefined) updateFields.spiceLevel = payload.spiceLevel;
  if (payload.calories !== undefined) updateFields.calories = payload.calories;
  if (payload.options !== undefined) updateFields.options = payload.options;
  if (payload.addons !== undefined) updateFields.addons = payload.addons;
  if (payload.position !== undefined) updateFields.position = Number(payload.position);

  const result = await buildCollection().findOneAndUpdate(
    { _id: new ObjectId(String(menuItemId)) },
    { $set: updateFields },
    { returnDocument: "after" }
  );

  return result.value;
};

const deleteMenuItem = async (menuItemId) => {
  const result = await buildCollection().deleteOne({
    _id: new ObjectId(String(menuItemId))
  });

  return result.deletedCount > 0;
};

export const menuItemModel = {
  createMenuItem,
  findById,
  findByIds,
  listByRestaurant,
  searchMenuItems,
  updateRating,
  incrementOrderMetrics,
  updateMenuItem,
  deleteMenuItem
};

