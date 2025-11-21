import { StatusCodes } from "http-status-codes";
import { orderService } from "~/services/orderService";
import {
  orderCreateSchema,
  orderStatusUpdateSchema
} from "~/validations/orderValidation";

const createOrder = async (req, res, next) => {
  try {
    const payload = await orderCreateSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const order = await orderService.createOrder(req.user.id, payload);
    res.status(StatusCodes.CREATED).json({
      message: "Tạo đơn hàng thành công.",
      data: order
    });
  } catch (error) {
    next(error);
  }
};

const listOrders = async (req, res, next) => {
  try {
    const orders = await orderService.listOrders(req.user.id, req.query);
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách đơn hàng thành công.",
      data: orders
    });
  } catch (error) {
    next(error);
  }
};

const getOrderDetail = async (req, res, next) => {
  try {
    const order = await orderService.getOrderDetail(
      req.user.id,
      req.params.orderId
    );
    res.status(StatusCodes.OK).json({
      message: "Lấy thông tin đơn hàng thành công.",
      data: order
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
    const order = await orderService.updateOrderStatus(
      req.user,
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

const getOrderTimeline = async (req, res, next) => {
  try {
    const timeline = await orderService.getOrderTimeline(
      req.user.id,
      req.params.orderId
    );
    res.status(StatusCodes.OK).json({
      message: "Lấy tiến trình đơn hàng thành công.",
      data: timeline
    });
  } catch (error) {
    next(error);
  }
};

const confirmDelivery = async (req, res, next) => {
  try {
    const order = await orderService.confirmDelivery(
      req.user.id,
      req.params.orderId
    );
    res.status(StatusCodes.OK).json({
      message: "Xác nhận đã nhận hàng thành công.",
      data: order
    });
  } catch (error) {
    next(error);
  }
};

export const orderController = {
  createOrder,
  listOrders,
  getOrderDetail,
  updateOrderStatus,
  getOrderTimeline,
  confirmDelivery
};

