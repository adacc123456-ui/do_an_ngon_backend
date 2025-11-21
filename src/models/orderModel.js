import { GET_DB } from "~/config/mongodb";
import { ObjectId } from "mongodb";

const ORDERS_COLLECTION = "orders";

const buildCollection = () => GET_DB().collection(ORDERS_COLLECTION);

const createOrder = async (payload) => {
  const now = new Date();
  const document = {
    userId: new ObjectId(String(payload.userId)),
    restaurantId: new ObjectId(String(payload.restaurantId)),
    items: payload.items.map((item) => ({
      menuItemId: new ObjectId(String(item.menuItemId)),
      name: item.name,
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
      totalPrice: Number(item.totalPrice) || 0,
      options: item.options?.map((option) => ({
        name: option.name,
        price: Number(option.price) || 0
      })),
      notes: item.notes || "",
      imageUrl: item.imageUrl || ""
    })),
    status: payload.status || "pending",
    statusHistory: [
      {
        status: payload.status || "pending",
        note: payload.statusNote || "Đơn hàng được tạo",
        createdAt: now
      }
    ],
    payment: {
      method: payload.payment?.method || "COD",
      status: payload.payment?.status || "pending",
      transactionId: payload.payment?.transactionId || null
    },
    deliveryAddress: payload.deliveryAddress,
    charges: {
      subtotal: Number(payload.charges?.subtotal) || 0,
      discount: Number(payload.charges?.discount) || 0,
      deliveryFee: Number(payload.charges?.deliveryFee) || 0,
      tax: Number(payload.charges?.tax) || 0,
      total: Number(payload.charges?.total) || 0
    },
    promotion: payload.promotion || null,
    notes: payload.notes || "",
    scheduledAt: payload.scheduledAt || null,
    estimatedDeliveryTime: payload.estimatedDeliveryTime || null,
    preparationTimeMinutes: payload.preparationTimeMinutes || null,
    readyAt: null,
    deliveredAt: null,
    cancelledAt: null,
    createdAt: now,
    updatedAt: now
  };

  const result = await buildCollection().insertOne(document);
  return { _id: result.insertedId, ...document };
};

const findById = async (orderId) => {
  return buildCollection().findOne({
    _id: new ObjectId(String(orderId))
  });
};

const listByUser = async (userId, filters = {}) => {
  const query = {
    userId: new ObjectId(String(userId))
  };

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.restaurantId) {
    query.restaurantId = new ObjectId(String(filters.restaurantId));
  }

  const cursor = buildCollection()
    .find(query)
    .sort({ createdAt: -1 })
    .skip(Number(filters.skip) || 0)
    .limit(Math.min(Number(filters.limit) || 20, 100));

  const [items, total] = await Promise.all([
    cursor.toArray(),
    buildCollection().countDocuments(query)
  ]);

  return { items, total };
};

const listByRestaurantIds = async (restaurantIds, filters = {}) => {
  const objectIds = restaurantIds.map((id) => new ObjectId(String(id)));
  const query = {
    restaurantId: { $in: objectIds }
  };

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.fromDate || filters.toDate) {
    query.createdAt = {};
    if (filters.fromDate) {
      query.createdAt.$gte = new Date(filters.fromDate);
    }
    if (filters.toDate) {
      query.createdAt.$lte = new Date(filters.toDate);
    }
  }

  const cursor = buildCollection()
    .find(query)
    .sort({ createdAt: -1 })
    .skip(Number(filters.skip) || 0)
    .limit(Math.min(Number(filters.limit) || 20, 100));

  const [items, total] = await Promise.all([
    cursor.toArray(),
    buildCollection().countDocuments(query)
  ]);

  return { items, total };
};

const updateOrderStatus = async (orderId, statusPayload) => {
  const now = new Date();
  const orderObjectId = new ObjectId(String(orderId));

  // Kiểm tra order tồn tại trước
  const existing = await buildCollection().findOne({ _id: orderObjectId });
  if (!existing) {
    return null;
  }

  const statusHistoryEntry = {
    status: statusPayload.status,
    note: statusPayload.note || "",
    createdAt: now
  };

  const updateDoc = {
    $set: {
      status: statusPayload.status,
      updatedAt: now
    },
    $push: {
      statusHistory: statusHistoryEntry
    }
  };

  if (statusPayload.status === "ready") {
    updateDoc.$set.readyAt = now;
  }
  if (statusPayload.status === "delivered") {
    updateDoc.$set.deliveredAt = now;
    updateDoc.$set["payment.status"] = "paid";
  }
  if (statusPayload.status === "cancelled") {
    updateDoc.$set.cancelledAt = now;
    updateDoc.$set["payment.status"] = "refunded";
  }

  // Dùng updateOne để đảm bảo update thành công
  const updateResult = await buildCollection().updateOne(
    { _id: orderObjectId },
    updateDoc
  );

  // Nếu không match hoặc không modified, return null
  if (!updateResult.acknowledged || updateResult.matchedCount === 0) {
    // eslint-disable-next-line no-console
    console.warn(
      `Failed to update order status: matchedCount=${updateResult.matchedCount}, ` +
      `modifiedCount=${updateResult.modifiedCount}`
    );
    return null;
  }

  // Query lại để lấy document đã update
  const updated = await buildCollection().findOne({ _id: orderObjectId });
  return updated;
};

const updateDeliveryEstimate = async (orderId, payload) => {
  const orderObjectId = new ObjectId(String(orderId));
  const now = new Date();

  const existing = await buildCollection().findOne({ _id: orderObjectId });
  if (!existing) {
    return null;
  }

  const updateDoc = {
    $set: {
      estimatedDeliveryTime: payload.estimatedDeliveryTime,
      preparationTimeMinutes:
        typeof payload.preparationTimeMinutes === "number"
          ? payload.preparationTimeMinutes
          : null,
      updatedAt: now
    }
  };

  if (payload.historyNote) {
    updateDoc.$push = {
      statusHistory: {
        status: payload.historyStatus || existing.status,
        note: payload.historyNote,
        createdAt: now
      }
    };
  }

  const updateResult = await buildCollection().updateOne(
    { _id: orderObjectId },
    updateDoc
  );

  if (!updateResult.acknowledged || updateResult.matchedCount === 0) {
    // eslint-disable-next-line no-console
    console.warn(
      `Failed to update order estimate: matchedCount=${updateResult.matchedCount}, modifiedCount=${updateResult.modifiedCount}`
    );
    return null;
  }

  return buildCollection().findOne({ _id: orderObjectId });
};

const updatePaymentStatus = async (orderId, paymentStatusPayload) => {
  const result = await buildCollection().findOneAndUpdate(
    { _id: new ObjectId(String(orderId)) },
    {
      $set: {
        "payment.status": paymentStatusPayload.status,
        "payment.transactionId": paymentStatusPayload.transactionId || null,
        updatedAt: new Date()
      }
    },
    {
      returnDocument: "after"
    }
  );

  return result.value;
};

const findDeliveredOrderItem = async (userId, restaurantId, menuItemId) => {
  const query = {
    userId: new ObjectId(String(userId)),
    restaurantId: new ObjectId(String(restaurantId)),
    status: "delivered"
  };

  if (menuItemId) {
    query.items = {
      $elemMatch: { menuItemId: new ObjectId(String(menuItemId)) }
    };
  }

  return buildCollection().findOne(query, {
    projection: {
      _id: 1,
      createdAt: 1,
      items: 1
    },
    sort: { createdAt: -1 }
  });
};

const listOrderTimeline = async (orderId) => {
  const order = await findById(orderId);
  return order?.statusHistory || [];
};

export const orderModel = {
  createOrder,
  findById,
  listByUser,
  listByRestaurantIds,
  updateOrderStatus,
  updateDeliveryEstimate,
  updatePaymentStatus,
  findDeliveredOrderItem,
  listOrderTimeline
};

