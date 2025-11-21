import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";
import { orderModel } from "~/models/orderModel";
import { reviewModel } from "~/models/reviewModel";
import { restaurantModel } from "~/models/restaurantModel";
import { menuItemModel } from "~/models/menuItemModel";
import { userModel } from "~/models/userModel";

const createReview = async (userId, payload) => {
  if (!payload.restaurantId) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Thiếu thông tin nhà hàng để đánh giá."
    );
  }

  if (!payload.orderId) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Bạn cần cung cấp đơn hàng đã hoàn thành để đánh giá."
    );
  }

  if (!payload.rating || payload.rating < 1 || payload.rating > 5) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Điểm đánh giá phải nằm trong khoảng 1-5."
    );
  }

  const existingReview = await reviewModel.findExistingReview(
    userId,
    payload.restaurantId,
    payload.menuItemId,
    payload.orderId
  );

  if (existingReview) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Bạn đã đánh giá cho đơn hàng này trước đó."
    );
  }

  // Kiểm tra chính xác orderId có status delivered và thuộc về user
  const order = await orderModel.findById(payload.orderId);
  if (!order) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy đơn hàng.");
  }

  if (order.userId.toString() !== userId.toString()) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn không có quyền đánh giá đơn hàng này."
    );
  }

  if (order.status !== "delivered") {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Bạn chỉ có thể đánh giá sau khi đơn hàng đã được giao thành công."
    );
  }

  if (order.restaurantId.toString() !== payload.restaurantId.toString()) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Đơn hàng không thuộc nhà hàng này."
    );
  }

  const review = await reviewModel.createReview({
    userId,
    restaurantId: payload.restaurantId,
    menuItemId: payload.menuItemId,
    orderId: payload.orderId,
    rating: payload.rating,
    comment: payload.comment,
    photos: payload.photos,
    tags: payload.tags,
    isVerified: true
  });

  await Promise.all([
    restaurantModel.updateRating(payload.restaurantId, payload.rating),
    payload.menuItemId
      ? menuItemModel.updateRating(payload.menuItemId, payload.rating)
      : Promise.resolve(),
    userModel.incrementReviewMetrics(userId)
  ]);

  return review;
};

const listRestaurantReviews = async (restaurantId, filters = {}) => {
  return reviewModel.findByRestaurant(restaurantId, filters);
};

const listMenuItemReviews = async (menuItemId, filters = {}) => {
  return reviewModel.findByMenuItem(menuItemId, filters);
};

const listMyReviews = async (userId) => {
  return reviewModel.listByUser(userId);
};

export const reviewService = {
  createReview,
  listRestaurantReviews,
  listMenuItemReviews,
  listMyReviews
};

