import { GET_DB } from "~/config/mongodb";
import { ObjectId } from "mongodb";

const RESTAURANTS_COLLECTION = "restaurants";

const buildCollection = () => GET_DB().collection(RESTAURANTS_COLLECTION);

const createRestaurant = async (payload) => {
  const now = new Date();
  const document = {
    name: payload.name,
    slug: payload.slug,
    description: payload.description || "",
    headline: payload.headline || "",
    heroImage: payload.heroImage || "",
    bannerImage: payload.bannerImage || "",
    phone: payload.phone || "",
    email: payload.email || "",
    website: payload.website || "",
    cuisineTypes: payload.cuisineTypes || [],
    tags: payload.tags || [],
    priceLevel: payload.priceLevel || 2,
    averagePrice: payload.averagePrice || 0,
    rating: {
      average: payload.rating?.average || 0,
      totalReviews: payload.rating?.totalReviews || 0
    },
    address: {
      street: payload.address?.street || "",
      ward: payload.address?.ward || "",
      district: payload.address?.district || "",
      city: payload.address?.city || "",
      locationHint: payload.address?.locationHint || ""
    },
    delivery: {
      baseFee: payload.delivery?.baseFee ?? 0,
      distanceThresholdKm: payload.delivery?.distanceThresholdKm ?? 5,
      feePerExtraKm: payload.delivery?.feePerExtraKm ?? 0,
      estimatedTime: payload.delivery?.estimatedTime || { min: 20, max: 45 },
      distanceKm: payload.delivery?.distanceKm ?? null
    },
    openingHours: payload.openingHours || [],
    highlights: payload.highlights || [],
    categories: payload.categories || [],
    social: payload.social || {},
    metrics: {
      popularityScore: payload.metrics?.popularityScore || 0,
      totalOrders: payload.metrics?.totalOrders || 0,
      totalFavorites: payload.metrics?.totalFavorites || 0,
      totalViews: payload.metrics?.totalViews || 0
    },
    status: payload.status || "active",
    isFeatured: payload.isFeatured ?? false,
    isAcceptingOrders: payload.isAcceptingOrders ?? true,
    ownerId: payload.ownerId ? new ObjectId(String(payload.ownerId)) : null,
    createdAt: now,
    updatedAt: now
  };

  const result = await buildCollection().insertOne(document);
  return {
    _id: result.insertedId,
    ...document
  };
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

const searchRestaurants = async (filters = {}) => {
  const {
    search,
    cuisineTypes,
    tags,
    priceMin,
    priceMax,
    ratingMin,
    distanceMax,
    district,
    city,
    sortBy = "popularity",
    sortOrder,
    limit = 20,
    skip = 0
  } = filters;

  const query = {
    status: "active",
    isAcceptingOrders: true
  };

  if (search) {
    const regex = new RegExp(search.trim(), "i");
    query.$or = [
      { name: regex },
      { description: regex },
      { headline: regex },
      { cuisineTypes: { $in: [regex] } },
      { tags: { $in: [regex] } }
    ];
  }

  if (cuisineTypes?.length) {
    query.cuisineTypes = { $in: cuisineTypes };
  }

  if (tags?.length) {
    query.tags = { $in: tags };
  }

  if (priceMin !== undefined || priceMax !== undefined) {
    query.averagePrice = {};
    if (priceMin !== undefined) query.averagePrice.$gte = Number(priceMin);
    if (priceMax !== undefined) query.averagePrice.$lte = Number(priceMax);
  }

  if (ratingMin !== undefined) {
    query["rating.average"] = { $gte: Number(ratingMin) };
  }

  if (distanceMax !== undefined) {
    query["delivery.distanceKm"] = { $ne: null, $lte: Number(distanceMax) };
  }

  if (district) {
    query["address.district"] = { $regex: new RegExp(district, "i") };
  }

  if (city) {
    query["address.city"] = { $regex: new RegExp(city, "i") };
  }

  const sort = {};
  switch (sortBy) {
  case "rating":
    sort["rating.average"] = sortOrder === "asc" ? 1 : -1;
    sort["rating.totalReviews"] = -1;
    break;
  case "price":
    sort.averagePrice = sortOrder === "desc" ? -1 : 1;
    break;
  case "distance":
    sort["delivery.distanceKm"] = sortOrder === "desc" ? -1 : 1;
    break;
  case "newest":
    sort.createdAt = sortOrder === "asc" ? 1 : -1;
    break;
  case "popularity":
  default:
    sort["metrics.popularityScore"] = sortOrder === "asc" ? 1 : -1;
    sort["metrics.totalOrders"] = sortOrder === "asc" ? 1 : -1;
    break;
  }

  const cursor = buildCollection()
    .find(query)
    .sort(sort)
    .skip(skip)
    .limit(Math.min(Number(limit) || 20, 100));

  const [items, total] = await Promise.all([
    cursor.toArray(),
    buildCollection().countDocuments(query)
  ]);

  return {
    items,
    total
  };
};

const listFeaturedRestaurants = async (limit = 6) => {
  // Ưu tiên lấy restaurants có isFeatured: true
  const featuredQuery = {
    status: "active",
    isFeatured: true,
    isAcceptingOrders: true
  };

  const featuredRestaurants = await buildCollection()
    .find(featuredQuery)
    .sort({ "metrics.popularityScore": -1, "rating.average": -1 })
    .limit(limit)
    .toArray();

  // Nếu đã đủ số lượng, trả về luôn
  if (featuredRestaurants.length >= limit) {
    return featuredRestaurants;
  }

  // Nếu chưa đủ, lấy thêm các restaurants khác (không cần isFeatured)
  const remaining = limit - featuredRestaurants.length;
  const featuredIds = featuredRestaurants.map((r) => r._id);

  const additionalQuery = {
    status: "active",
    isAcceptingOrders: true,
    _id: { $nin: featuredIds }
  };

  const additionalRestaurants = await buildCollection()
    .find(additionalQuery)
    .sort({ "metrics.popularityScore": -1, "rating.average": -1, createdAt: -1 })
    .limit(remaining)
    .toArray();

  return [...featuredRestaurants, ...additionalRestaurants];
};

const toggleAcceptingOrders = async (restaurantId, isAcceptingOrders) => {
  const now = new Date();
  const restaurantObjectId = new ObjectId(String(restaurantId));

  // Kiểm tra restaurant tồn tại trước
  const existing = await buildCollection().findOne({ _id: restaurantObjectId });
  if (!existing) {
    return null;
  }

  // Dùng updateOne để đảm bảo update thành công
  const updateResult = await buildCollection().updateOne(
    { _id: restaurantObjectId },
    {
      $set: {
        isAcceptingOrders: Boolean(isAcceptingOrders),
        updatedAt: now
      }
    }
  );

  // Nếu không match hoặc không modified, return null
  if (!updateResult.acknowledged || updateResult.matchedCount === 0) {
    console.warn(
      `Failed to update isAcceptingOrders: matchedCount=${updateResult.matchedCount}, ` +
      `modifiedCount=${updateResult.modifiedCount}`
    );
    return null;
  }

  // Query lại để lấy document đã update
  const updated = await buildCollection().findOne({ _id: restaurantObjectId });
  return updated;
};

const updateRating = async (restaurantId, ratingValue) => {
  const restaurant = await findById(restaurantId);
  if (!restaurant) return null;

  const currentAverage = restaurant.rating?.average || 0;
  const currentCount = restaurant.rating?.totalReviews || 0;

  const newCount = currentCount + 1;
  const newAverage =
    Math.round(((currentAverage * currentCount + ratingValue) / newCount) * 10) /
    10;

  await buildCollection().updateOne(
    { _id: new ObjectId(String(restaurantId)) },
    {
      $set: {
        "rating.average": newAverage,
        updatedAt: new Date()
      },
      $inc: {
        "rating.totalReviews": 1,
        "metrics.popularityScore": ratingValue,
        "metrics.totalReviews": 1
      }
    }
  );

  return { average: newAverage, totalReviews: newCount };
};

const incrementOrderMetrics = async (restaurantId, totalAmount = 0) => {
  return buildCollection().updateOne(
    { _id: new ObjectId(String(restaurantId)) },
    {
      $inc: {
        "metrics.totalOrders": 1,
        "metrics.popularityScore": Math.max(1, Number(totalAmount) / 100000)
      },
      $set: {
        updatedAt: new Date()
      }
    }
  );
};

const getCategories = async (restaurantId) => {
  const restaurant = await buildCollection().findOne(
    { _id: new ObjectId(String(restaurantId)) },
    {
      projection: { categories: 1, name: 1 }
    }
  );

  return restaurant?.categories || [];
};

export const restaurantModel = {
  createRestaurant,
  findById,
  findByIds,
  searchRestaurants,
  listFeaturedRestaurants,
  updateRating,
  incrementOrderMetrics,
  getCategories,
  toggleAcceptingOrders
};

