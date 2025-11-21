import { StatusCodes } from "http-status-codes";
import { vendorOrderService } from "~/services/vendorOrderService";
import {
  orderStatusUpdateSchema,
  orderDeliveryEstimateSchema
} from "~/validations/orderValidation";

const listOrders = async (req, res, next) => {
  try {
    const orders = await vendorOrderService.listOrders(req.user.id, req.query);
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách đơn hàng nhà hàng thành công.",
      data: orders
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const payload = await orderStatusUpdateSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const order = await vendorOrderService.updateOrderStatus(
      req.user.id,
      req.params.orderId,
      payload
    );
    res.status(StatusCodes.OK).json({
      message: "Cập nhật trạng thái đơn hàng thành công.",
      data: order
    });
  } catch (error) {
    next(error);
  }
};

const updateDeliveryEstimate = async (req, res, next) => {
  try {
    const payload = await orderDeliveryEstimateSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const order = await vendorOrderService.updateDeliveryEstimate(
      req.user.id,
      req.params.orderId,
      payload
    );
    res.status(StatusCodes.OK).json({
      message: "Cập nhật thời gian giao dự kiến thành công.",
      data: order
    });
  } catch (error) {
    next(error);
  }
};

export const vendorOrderController = {
  listOrders,
  updateOrderStatus,
  updateDeliveryEstimate
};

