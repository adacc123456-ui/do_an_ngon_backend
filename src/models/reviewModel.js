import { GET_DB } from "~/config/mongodb";
import { ObjectId } from "mongodb";

const REVIEWS_COLLECTION = "reviews";

const buildCollection = () => GET_DB().collection(REVIEWS_COLLECTION);

const createReview = async (payload) => {
  const now = new Date();
  const document = {
    userId: new ObjectId(String(payload.userId)),
    restaurantId: new ObjectId(String(payload.restaurantId)),
    menuItemId: payload.menuItemId
      ? new ObjectId(String(payload.menuItemId))
      : null,
    orderId: payload.orderId ? new ObjectId(String(payload.orderId)) : null,
    rating: Number(payload.rating) || 0,
    comment: payload.comment || "",
    photos: payload.photos || [],
    tags: payload.tags || [],
    isVerified: payload.isVerified ?? true,
    responses: payload.responses || [],
    helpfulCount: 0,
    reportedCount: 0,
    createdAt: now,
    updatedAt: now
  };

  const result = await buildCollection().insertOne(document);
  return { _id: result.insertedId, ...document };
};

const findByRestaurant = async (restaurantId, filters = {}) => {
  const query = {
    restaurantId: new ObjectId(String(restaurantId))
  };

  if (filters.menuItemId) {
    query.menuItemId = new ObjectId(String(filters.menuItemId));
  }

  if (filters.rating) {
    query.rating = Number(filters.rating);
  }

  const cursor = buildCollection()
    .find(query)
    .sort({ createdAt: -1 })
    .skip(Number(filters.skip) || 0)
    .limit(Math.min(Number(filters.limit) || 20, 100));

  const [items, total] = await Promise.all([
    cursor.toArray(),
    buildCollection().countDocuments(query)
  ]);

  return { items, total };
};

const findByMenuItem = async (menuItemId, filters = {}) => {
  const query = {
    menuItemId: new ObjectId(String(menuItemId))
  };

  if (filters.rating) {
    query.rating = Number(filters.rating);
  }

  const cursor = buildCollection()
    .find(query)
    .sort({ createdAt: -1 })
    .skip(Number(filters.skip) || 0)
    .limit(Math.min(Number(filters.limit) || 20, 100));

  const [items, total] = await Promise.all([
    cursor.toArray(),
    buildCollection().countDocuments(query)
  ]);

  return { items, total };
};

const listByUser = async (userId) => {
  return buildCollection()
    .find({ userId: new ObjectId(String(userId)) })
    .sort({ createdAt: -1 })
    .toArray();
};

const findExistingReview = async (userId, restaurantId, menuItemId, orderId) => {
  const query = {
    userId: new ObjectId(String(userId)),
    restaurantId: new ObjectId(String(restaurantId))
  };

  if (menuItemId) {
    query.menuItemId = new ObjectId(String(menuItemId));
  }

  if (orderId) {
    query.orderId = new ObjectId(String(orderId));
  }

  return buildCollection().findOne(query);
};

const findByOrderId = async (orderId, userId) => {
  const query = {
    orderId: new ObjectId(String(orderId))
  };

  if (userId) {
    query.userId = new ObjectId(String(userId));
  }

  const reviews = await buildCollection()
    .find(query)
    .sort({ createdAt: -1 })
    .toArray();

  // Phân loại reviews: restaurant review (menuItemId = null) và item reviews
  let restaurantReview = null;
  const itemReviews = {};

  reviews.forEach((review) => {
    if (!review.menuItemId) {
      // Review cho restaurant
      restaurantReview = review;
    } else {
      // Review cho menuItem
      const menuItemIdStr = review.menuItemId.toString();
      if (!itemReviews[menuItemIdStr]) {
        itemReviews[menuItemIdStr] = review;
      }
    }
  });

  return {
    restaurant: restaurantReview,
    items: itemReviews
  };
};

export const reviewModel = {
  createReview,
  findByRestaurant,
  findByMenuItem,
  listByUser,
  findExistingReview,
  findByOrderId
};

