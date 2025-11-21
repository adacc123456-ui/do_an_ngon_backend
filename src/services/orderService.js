import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";
import { userModel } from "~/models/userModel";
import { restaurantModel } from "~/models/restaurantModel";
import { menuItemModel } from "~/models/menuItemModel";
import { orderModel } from "~/models/orderModel";
import { reviewModel } from "~/models/reviewModel";
import { promotionService } from "~/services/promotionService";

const buildOrderItems = (requestedItems, menuItems, restaurantId) => {
  if (!requestedItems?.length) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Giỏ hàng đang trống. Vui lòng thêm món ăn trước khi đặt hàng."
    );
  }

  const menuItemMap = new Map(
    menuItems.map((item) => [item._id.toString(), item])
  );

  let subtotal = 0;
  const orderItems = requestedItems.map((requestedItem) => {
    const menuItem = menuItemMap.get(String(requestedItem.menuItemId));
    if (!menuItem) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Có món ăn không tồn tại hoặc đã bị xóa khỏi thực đơn."
      );
    }

    if (menuItem.restaurantId.toString() !== restaurantId.toString()) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Một số món ăn không thuộc nhà hàng đã chọn."
      );
    }

    if (menuItem.isAvailable === false) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        `Món ${menuItem.name} hiện không còn phục vụ.`
      );
    }

    const quantity = Number(requestedItem.quantity) || 1;
    const selectedOptions = requestedItem.selectedOptions || [];
    const optionDetails = selectedOptions.map((option) => ({
      name: option.name,
      price: Number(option.price) || 0
    }));

    const optionsTotal = optionDetails.reduce(
      (sum, option) => sum + option.price,
      0
    );
    const unitPrice = Number(menuItem.price) + optionsTotal;
    const totalPrice = unitPrice * quantity;

    subtotal += totalPrice;

    return {
      menuItemId: menuItem._id,
      name: menuItem.name,
      quantity,
      price: Number(menuItem.price),
      totalPrice,
      options: optionDetails,
      notes: requestedItem.notes || "",
      imageUrl: menuItem.imageUrl || ""
    };
  });

  return {
    orderItems,
    subtotal
  };
};

const resolveDeliveryAddress = (user, payload) => {
  if (payload.deliveryAddress) {
    return {
      ...payload.deliveryAddress,
      isCustom: true
    };
  }

  if (payload.addressId && user?.addresses?.length) {
    const found = user.addresses.find(
      (address) => address._id.toString() === payload.addressId.toString()
    );
    if (found) return { ...found, isCustom: false };
  }

  if (user?.defaultAddressId) {
    const found = user.addresses?.find((address) =>
      address._id.equals(user.defaultAddressId)
    );
    if (found) return { ...found, isCustom: false };
  }

  throw new ApiError(
    StatusCodes.BAD_REQUEST,
    "Vui lòng chọn hoặc tạo địa chỉ giao hàng."
  );
};

const createOrder = async (userId, payload) => {
  const [user, restaurant] = await Promise.all([
    userModel.findById(userId),
    restaurantModel.findById(payload.restaurantId)
  ]);

  if (!user) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Không tìm thấy người dùng.");
  }

  if (!restaurant) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy nhà hàng.");
  }

  const menuItems = await menuItemModel.findByIds(
    payload.items.map((item) => item.menuItemId)
  );

  const { orderItems, subtotal } = buildOrderItems(
    payload.items,
    menuItems,
    restaurant._id
  );

  const deliveryAddress = resolveDeliveryAddress(user, payload);

  const deliveryFee =
    payload.deliveryFee ??
    restaurant.delivery?.baseFee ??
    restaurant.deliveryFee ??
    0;

  let discountAmount = 0;
  let promotion = null;

  if (payload.promotionCode) {
    const promotionResult = await promotionService.validatePromotionCode({
      code: payload.promotionCode,
      restaurantId: restaurant._id,
      subtotal
    });
    discountAmount = promotionResult.discountAmount;
    promotion = promotionResult.promotion;
  }

  const totalBeforeFees = Math.max(subtotal - discountAmount, 0);
  const total = totalBeforeFees + Number(deliveryFee);

  const orderPayload = {
    userId,
    restaurantId: restaurant._id,
    items: orderItems,
    status: "pending",
    payment: {
      method: payload.paymentMethod || "COD",
      status: "pending"
    },
    deliveryAddress: {
      label: deliveryAddress.label || "Địa chỉ giao hàng",
      recipientName: deliveryAddress.recipientName || user.name,
      phone: deliveryAddress.phone || user.phone,
      street: deliveryAddress.street || "",
      ward: deliveryAddress.ward || "",
      district: deliveryAddress.district || "",
      city: deliveryAddress.city || "",
      note: deliveryAddress.note || "",
      isCustom: deliveryAddress.isCustom || false
    },
    charges: {
      subtotal,
      discount: discountAmount,
      deliveryFee: Number(deliveryFee),
      tax: 0,
      total
    },
    promotion: promotion
      ? {
        _id: promotion._id,
        code: promotion.code,
        description: promotion.description,
        discountType: promotion.discountType,
        discountValue: promotion.discountValue,
        discountAmount
      }
      : null,
    notes: payload.notes || "",
    estimatedDeliveryTime:
      payload.estimatedDeliveryTime || restaurant.delivery?.estimatedTime || null,
    statusNote: payload.statusNote
  };

  const order = await orderModel.createOrder(orderPayload);

  if (promotion) {
    await promotionService.markPromotionUsed(promotion);
  }

  await Promise.all([
    userModel.incrementOrderMetrics(userId, {
      total,
      orderedAt: order.createdAt
    }),
    restaurantModel.incrementOrderMetrics(restaurant._id, total),
    menuItemModel.incrementOrderMetrics(orderItems.map((item) => item.menuItemId))
  ]);

  return order;
};

const listOrders = async (userId, filters = {}) => {
  const { items, total } = await orderModel.listByUser(userId, filters);

  // Lấy tất cả restaurantIds unique từ danh sách orders
  const restaurantIds = [
    ...new Set(items.map((order) => order.restaurantId?.toString()).filter(Boolean))
  ];

  // Lấy thông tin restaurants
  let restaurantMap = new Map();
  if (restaurantIds.length) {
    const restaurants = await restaurantModel.findByIds(restaurantIds);
    restaurantMap = new Map(
      restaurants.map((restaurant) => [
        restaurant._id.toString(),
        {
          name: restaurant.name,
          slug: restaurant.slug,
          heroImage: restaurant.heroImage
        }
      ])
    );
  }

  // Thêm thông tin restaurant vào mỗi order
  const enrichedItems = items.map((order) => {
    const restaurant = restaurantMap.get(order.restaurantId?.toString());
    return {
      ...order,
      restaurant: restaurant || null,
      restaurantName: restaurant?.name || null
    };
  });

  return {
    items: enrichedItems,
    total
  };
};

const getOrderDetail = async (userId, orderId) => {
  const order = await orderModel.findById(orderId);
  if (!order || order.userId.toString() !== userId.toString()) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy đơn hàng.");
  }

  // Lấy thông tin đánh giá cho đơn hàng này
  const reviews = await reviewModel.findByOrderId(orderId, userId);

  // Tạo object review với restaurant review và item reviews
  const reviewData = {
    restaurant: reviews.restaurant || null,
    items: reviews.items || {}
  };

  // Kiểm tra xem đã có review nào chưa
  const hasReview = !!reviews.restaurant || Object.keys(reviews.items || {}).length > 0;

  // Lấy thông tin restaurant
  let restaurantInfo = null;
  if (order.restaurantId) {
    const restaurant = await restaurantModel.findById(order.restaurantId);
    if (restaurant) {
      restaurantInfo = {
        name: restaurant.name,
        slug: restaurant.slug,
        heroImage: restaurant.heroImage
      };
    }
  }

  return {
    ...order,
    restaurant: restaurantInfo,
    restaurantName: restaurantInfo?.name || null,
    review: reviewData,
    hasReview
  };
};

const updateOrderStatus = async (user, orderId, payload) => {
  const order = await orderModel.findById(orderId);
  if (!order) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy đơn hàng.");
  }

  const isOwner = order.userId.toString() === user.id.toString();
  const isAdmin = user.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn không có quyền cập nhật đơn hàng này."
    );
  }

  // Kiểm tra nếu user muốn hủy đơn
  if (payload.status === "cancelled") {
    if (!isOwner && !isAdmin) {
      throw new ApiError(
        StatusCodes.FORBIDDEN,
        "Bạn không được phép hủy đơn hàng này."
      );
    }

    // Không cho phép hủy nếu đơn đã được giao
    if (order.status === "delivered") {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Không thể hủy đơn hàng đã được giao."
      );
    }

    // Không cho phép hủy nếu đơn đã bị hủy trước đó
    if (order.status === "cancelled") {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Đơn hàng này đã bị hủy trước đó."
      );
    }
  }

  const updated = await orderModel.updateOrderStatus(orderId, {
    status: payload.status,
    note: payload.note
  });

  if (!updated) {
    console.error(
      `Failed to update order ${orderId} to status ${payload.status}. ` +
      `Current status: ${order.status}, User: ${user.id}`
    );
    throw new ApiError(StatusCodes.BAD_REQUEST, "Không thể cập nhật đơn hàng.");
  }

  return updated;
};

const getOrderTimeline = async (userId, orderId) => {
  const order = await orderModel.findById(orderId);
  if (!order || order.userId.toString() !== userId.toString()) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy đơn hàng.");
  }
  return order.statusHistory || [];
};

const confirmDelivery = async (userId, orderId) => {
  const order = await orderModel.findById(orderId);
  if (!order) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy đơn hàng.");
  }

  if (order.userId.toString() !== userId.toString()) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn không có quyền xác nhận đơn hàng này."
    );
  }

  // Chỉ cho phép xác nhận khi đơn hàng đang ở trạng thái delivering
  if (order.status !== "delivering") {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      `Chỉ có thể xác nhận đã nhận hàng khi đơn hàng đang ở trạng thái "delivering". Trạng thái hiện tại: ${order.status}`
    );
  }

  const updated = await orderModel.updateOrderStatus(orderId, {
    status: "delivered",
    note: "Khách hàng đã xác nhận nhận hàng"
  });

  if (!updated) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Không thể xác nhận đơn hàng. Vui lòng thử lại."
    );
  }

  return updated;
};

export const orderService = {
  createOrder,
  listOrders,
  getOrderDetail,
  updateOrderStatus,
  getOrderTimeline,
  confirmDelivery
};

