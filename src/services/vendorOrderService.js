import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";
import { userModel } from "~/models/userModel";
import { orderModel } from "~/models/orderModel";
import { ORDER_STATUSES } from "~/utils/constants";

const ALLOWED_STATUS_FLOW = [
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.DELIVERING,
  ORDER_STATUSES.DELIVERED,
  ORDER_STATUSES.CANCELLED
];

const ensureVendorAccess = async (userId) => {
  const vendor = await userModel.findById(userId);
  if (!vendor) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Không tìm thấy người dùng.");
  }

  if (!Array.isArray(vendor.managedRestaurants) || vendor.managedRestaurants.length === 0) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn không được phép truy cập danh sách đơn hàng của nhà hàng."
    );
  }

  return vendor;
};

const listOrders = async (userId, filters = {}) => {
  const vendor = await ensureVendorAccess(userId);
  const restaurantIds = vendor.managedRestaurants.map((id) => id.toString());
  return orderModel.listByRestaurantIds(restaurantIds, filters);
};

const updateOrderStatus = async (userId, orderId, payload) => {
  const vendor = await ensureVendorAccess(userId);
  const order = await orderModel.findById(orderId);

  if (!order) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy đơn hàng.");
  }

  const restaurantIds = vendor.managedRestaurants.map((id) => id.toString());
  if (!restaurantIds.includes(order.restaurantId.toString())) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn không được phép cập nhật đơn hàng này."
    );
  }

  if (!ALLOWED_STATUS_FLOW.includes(payload.status)) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Trạng thái không hợp lệ cho nhà hàng."
    );
  }

  return orderModel.updateOrderStatus(orderId, {
    status: payload.status,
    note: payload.note
  });
};

const ALLOWED_ESTIMATE_STATUSES = [
  ORDER_STATUSES.PENDING,
  ORDER_STATUSES.CONFIRMED
];

const updateDeliveryEstimate = async (userId, orderId, payload) => {
  const vendor = await ensureVendorAccess(userId);
  const order = await orderModel.findById(orderId);

  if (!order) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy đơn hàng.");
  }

  const restaurantIds = vendor.managedRestaurants.map((id) => id.toString());
  if (!restaurantIds.includes(order.restaurantId.toString())) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn không được phép cập nhật đơn hàng này."
    );
  }

  if (!ALLOWED_ESTIMATE_STATUSES.includes(order.status)) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Chỉ được cập nhật thời gian giao khi đơn đang chờ xác nhận."
    );
  }

  const historyNote =
    payload.note ||
    `Ước tính giao trong ${payload.estimatedDeliveryTime.min}-${payload.estimatedDeliveryTime.max} phút.`;

  const updated = await orderModel.updateDeliveryEstimate(orderId, {
    estimatedDeliveryTime: payload.estimatedDeliveryTime,
    preparationTimeMinutes: payload.preparationTimeMinutes,
    historyNote,
    historyStatus: order.status
  });

  return updated;
};

export const vendorOrderService = {
  listOrders,
  updateOrderStatus,
  updateDeliveryEstimate
};

