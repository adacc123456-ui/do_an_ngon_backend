import { StatusCodes } from "http-status-codes";
import { vendorRestaurantService } from "~/services/vendorRestaurantService";
import Joi from "joi";

const toggleAcceptingOrdersSchema = Joi.object({
  isAcceptingOrders: Joi.boolean().required()
});

const toggleAcceptingOrders = async (req, res, next) => {
  try {
    const payload = await toggleAcceptingOrdersSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const restaurant = await vendorRestaurantService.toggleAcceptingOrders(
      req.user.id,
      req.params.restaurantId,
      payload.isAcceptingOrders
    );
    res.status(StatusCodes.OK).json({
      message: payload.isAcceptingOrders
        ? "Đã bật nhận đơn cho nhà hàng."
        : "Đã tắt nhận đơn cho nhà hàng.",
      data: restaurant
    });
  } catch (error) {
    next(error);
  }
};

export const vendorRestaurantController = {
  toggleAcceptingOrders
};

