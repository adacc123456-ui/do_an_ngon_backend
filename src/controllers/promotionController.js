import { StatusCodes } from "http-status-codes";
import { promotionService } from "~/services/promotionService";
import ApiError from "~/utils/ApiError";

const listPromotions = async (req, res, next) => {
  try {
    const promotions = await promotionService.listPromotions(req.query);
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách khuyến mãi thành công.",
      data: promotions
    });
  } catch (error) {
    next(error);
  }
};

const validatePromotion = async (req, res, next) => {
  try {
    const subtotal = Number(req.body.subtotal);
    if (Number.isNaN(subtotal)) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Giá trị đơn hàng không hợp lệ."
      );
    }
    const result = await promotionService.validatePromotionCode({
      code: req.body.code,
      restaurantId: req.body.restaurantId,
      subtotal
    });
    res.status(StatusCodes.OK).json({
      message: "Mã khuyến mãi hợp lệ.",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const promotionController = {
  listPromotions,
  validatePromotion
};

