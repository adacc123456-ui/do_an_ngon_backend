import { StatusCodes } from "http-status-codes";
import { reviewService } from "~/services/reviewService";
import { createReviewSchema } from "~/validations/reviewValidation";

const createReview = async (req, res, next) => {
  try {
    const payload = await createReviewSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const review = await reviewService.createReview(req.user.id, payload);
    res.status(StatusCodes.CREATED).json({
      message: "Gửi đánh giá thành công.",
      data: review
    });
  } catch (error) {
    next(error);
  }
};

const listRestaurantReviews = async (req, res, next) => {
  try {
    const reviews = await reviewService.listRestaurantReviews(
      req.params.restaurantId,
      req.query
    );
    res.status(StatusCodes.OK).json({
      message: "Lấy đánh giá nhà hàng thành công.",
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

const listMenuItemReviews = async (req, res, next) => {
  try {
    const reviews = await reviewService.listMenuItemReviews(
      req.params.menuItemId,
      req.query
    );
    res.status(StatusCodes.OK).json({
      message: "Lấy đánh giá món ăn thành công.",
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

const listMyReviews = async (req, res, next) => {
  try {
    const reviews = await reviewService.listMyReviews(req.user.id);
    res.status(StatusCodes.OK).json({
      message: "Lấy đánh giá của bạn thành công.",
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

export const reviewController = {
  createReview,
  listRestaurantReviews,
  listMenuItemReviews,
  listMyReviews
};

