import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";
import { userModel } from "~/models/userModel";
import { restaurantModel } from "~/models/restaurantModel";

const ensureVendorRestaurant = async (userId, restaurantId) => {
  const vendor = await userModel.findById(userId, { includeSensitive: true });
  if (!vendor) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Không tìm thấy người dùng.");
  }

  if (
    !Array.isArray(vendor.managedRestaurants) ||
    vendor.managedRestaurants.length === 0
  ) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn chưa được gán quyền quản lý nhà hàng nào."
    );
  }

  const managedIds = vendor.managedRestaurants.map((id) => id.toString());
  const targetId = restaurantId.toString();

  if (!managedIds.includes(targetId)) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn không có quyền quản lý nhà hàng này."
    );
  }

  const restaurant = await restaurantModel.findById(targetId);
  if (!restaurant) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy nhà hàng.");
  }

  return { vendor, restaurantId: targetId, restaurant };
};

const toggleAcceptingOrders = async (userId, restaurantId, isAcceptingOrders) => {
  const { restaurant } = await ensureVendorRestaurant(userId, restaurantId);

  const updated = await restaurantModel.toggleAcceptingOrders(
    restaurantId,
    isAcceptingOrders
  );

  if (!updated) {
    console.error(
      `Failed to update isAcceptingOrders for restaurant ${restaurantId}. ` +
      `Restaurant exists: ${!!restaurant}`
    );
    throw new ApiError(
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Không thể cập nhật trạng thái nhận đơn. Vui lòng thử lại."
    );
  }

  return updated;
};

export const vendorRestaurantService = {
  toggleAcceptingOrders
};

