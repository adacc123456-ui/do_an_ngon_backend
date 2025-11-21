import { GET_DB } from "~/config/mongodb";
import { ObjectId } from "mongodb";

const PROMOTIONS_COLLECTION = "promotions";

const buildCollection = () => GET_DB().collection(PROMOTIONS_COLLECTION);

const createPromotion = async (payload) => {
  const now = new Date();
  const document = {
    code: payload.code.trim().toUpperCase(),
    description: payload.description || "",
    discountType: payload.discountType || "percentage",
    discountValue: Number(payload.discountValue) || 0,
    maxDiscountValue: payload.maxDiscountValue
      ? Number(payload.maxDiscountValue)
      : null,
    minOrderValue: payload.minOrderValue ? Number(payload.minOrderValue) : 0,
    usageLimit: payload.usageLimit ? Number(payload.usageLimit) : null,
    usedCount: 0,
    startDate: payload.startDate ? new Date(payload.startDate) : now,
    endDate: payload.endDate ? new Date(payload.endDate) : null,
    applicableRestaurantIds: payload.applicableRestaurantIds?.map(
      (id) => new ObjectId(String(id))
    ),
    status: payload.status || "active",
    autoApply: payload.autoApply ?? false,
    metadata: payload.metadata || {},
    createdAt: now,
    updatedAt: now
  };

  const result = await buildCollection().insertOne(document);
  return { _id: result.insertedId, ...document };
};

const findByCode = async (code) => {
  return buildCollection().findOne({
    code: code.trim().toUpperCase()
  });
};

const listActivePromotions = async (filters = {}) => {
  const now = new Date();
  const query = {
    status: "active",
    $and: [
      { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] }
    ]
  };

  if (filters.restaurantId) {
    query.$or = [
      { applicableRestaurantIds: { $exists: false } },
      { applicableRestaurantIds: { $size: 0 } },
      {
        applicableRestaurantIds: {
          $in: [new ObjectId(String(filters.restaurantId))]
        }
      }
    ];
  }

  if (filters.autoApply !== undefined) {
    query.autoApply = Boolean(filters.autoApply);
  }

  return buildCollection().find(query).sort({ createdAt: -1 }).toArray();
};

const incrementUsage = async (promotionId) => {
  return buildCollection().updateOne(
    {
      _id: new ObjectId(String(promotionId)),
      $or: [
        { usageLimit: null },
        { usageLimit: 0 },
        { $expr: { $lt: ["$usedCount", "$usageLimit"] } }
      ]
    },
    {
      $inc: { usedCount: 1 },
      $set: { updatedAt: new Date() }
    }
  );
};

const decrementUsage = async (promotionId) => {
  return buildCollection().updateOne(
    { _id: new ObjectId(String(promotionId)), usedCount: { $gt: 0 } },
    {
      $inc: { usedCount: -1 },
      $set: { updatedAt: new Date() }
    }
  );
};

export const promotionModel = {
  createPromotion,
  findByCode,
  listActivePromotions,
  incrementUsage,
  decrementUsage
};

