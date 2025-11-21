import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";
import { promotionModel } from "~/models/promotionModel";

const sanitizePromotion = (promotion) => {
  if (!promotion) return null;
  const {
    usageLimit,
    usedCount,
    applicableRestaurantIds,
    ...rest
  } = promotion;
  return {
    ...rest,
    usageLimit,
    usedCount,
    applicableRestaurantIds: applicableRestaurantIds?.map((id) => id.toString())
  };
};

const listPromotions = async (filters = {}) => {
  const promotions = await promotionModel.listActivePromotions(filters);
  return promotions.map(sanitizePromotion);
};

const validatePromotionCode = async ({ code, restaurantId, subtotal }) => {
  if (!code) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Thiếu mã khuyến mãi.");
  }

  const promotion = await promotionModel.findByCode(code);
  if (!promotion) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Mã khuyến mãi không tồn tại.");
  }

  if (promotion.status !== "active") {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Mã khuyến mãi đã hết hiệu lực.");
  }

  const now = new Date();
  if (promotion.startDate && promotion.startDate > now) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Mã khuyến mãi chưa đến thời gian sử dụng.");
  }

  if (promotion.endDate && promotion.endDate < now) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Mã khuyến mãi đã hết hạn.");
  }

  if (
    promotion.usageLimit &&
    promotion.usageLimit > 0 &&
    promotion.usedCount >= promotion.usageLimit
  ) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Mã khuyến mãi đã được sử dụng hết.");
  }

  if (promotion.minOrderValue && subtotal < promotion.minOrderValue) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      `Đơn hàng cần tối thiểu ${promotion.minOrderValue.toLocaleString()}đ để sử dụng mã.`
    );
  }

  if (promotion.applicableRestaurantIds?.length && restaurantId) {
    const allowed = promotion.applicableRestaurantIds.some(
      (id) => id.toString() === restaurantId.toString()
    );
    if (!allowed) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Mã khuyến mãi không áp dụng cho nhà hàng này."
      );
    }
  }

  let discountAmount = 0;
  if (promotion.discountType === "percentage") {
    discountAmount = (subtotal * promotion.discountValue) / 100;
    if (promotion.maxDiscountValue) {
      discountAmount = Math.min(discountAmount, promotion.maxDiscountValue);
    }
  } else if (promotion.discountType === "fixed") {
    discountAmount = promotion.discountValue;
  }

  discountAmount = Math.min(discountAmount, subtotal);

  return {
    promotion: sanitizePromotion(promotion),
    discountAmount,
    totalAfterDiscount: Math.max(subtotal - discountAmount, 0)
  };
};

const markPromotionUsed = async (promotion) => {
  if (!promotion?._id) return;
  await promotionModel.incrementUsage(promotion._id);
};

const rollbackPromotionUsage = async (promotion) => {
  if (!promotion?._id) return;
  await promotionModel.decrementUsage(promotion._id);
};

export const promotionService = {
  listPromotions,
  validatePromotionCode,
  markPromotionUsed,
  rollbackPromotionUsage
};

