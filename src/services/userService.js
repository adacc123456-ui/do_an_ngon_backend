import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";
import { userModel } from "~/models/userModel";
import { restaurantModel } from "~/models/restaurantModel";

const getProfile = async (userId) => {
  const user = await userModel.findById(userId);
  if (!user) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy người dùng.");
  }
  return userModel.sanitizeUser(user);
};

const updateProfile = async (userId, payload) => {
  if (payload.phone) {
    const existingPhone = await userModel.findByPhone(payload.phone, {
      includeSensitive: true
    });
    if (existingPhone && existingPhone._id.toString() !== userId.toString()) {
      throw new ApiError(
        StatusCodes.CONFLICT,
        "Số điện thoại đã được sử dụng bởi tài khoản khác."
      );
    }
  }

  const result = await userModel.updateProfile(userId, payload);
  if (!result.value) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy người dùng.");
  }

  return userModel.sanitizeUser(result.value);
};

const listAddresses = async (userId) => {
  // Kiểm tra user tồn tại trước khi lấy danh sách địa chỉ
  const user = await userModel.findById(userId);
  if (!user) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy người dùng.");
  }
  return userModel.listAddresses(userId);
};

const createAddress = async (userId, payload) => {
  // Kiểm tra user tồn tại trước khi thêm địa chỉ
  const user = await userModel.findById(userId);
  if (!user) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy người dùng.");
  }
  
  let address;
  try {
    address = await userModel.addAddress(userId, payload);
  } catch (error) {
    console.error("Error in addAddress:", error);
    throw error;
  }
  
  // Nếu address là null hoặc undefined, throw error
  if (!address) {
    console.error(`addAddress returned null/undefined for user ${userId}`);
    throw new ApiError(
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Không thể thêm địa chỉ. Vui lòng thử lại."
    );
  }
  
  return address;
};

const updateAddress = async (userId, addressId, payload) => {
  const address = await userModel.updateAddress(userId, addressId, payload);
  if (!address) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy địa chỉ.");
  }
  return address;
};

const deleteAddress = async (userId, addressId) => {
  const result = await userModel.removeAddress(userId, addressId);
  if (!result || result.modifiedCount === 0) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy địa chỉ.");
  }
  return true;
};

const markDefaultAddress = async (userId, addressId) => {
  const result = await userModel.setDefaultAddress(userId, addressId);
  if (!result) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy địa chỉ.");
  }
  return addressId;
};

const updateManagedRestaurants = async (targetUserId, payload) => {
  const { restaurantIds = [], mode = "replace" } = payload;
  const normalizedIds = [
    ...new Set(restaurantIds.map((id) => id?.toString().trim()).filter(Boolean))
  ];

  if (mode === "append" && normalizedIds.length === 0) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Vui lòng cung cấp danh sách nhà hàng hợp lệ."
    );
  }

  if (mode === "remove" && normalizedIds.length === 0) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Vui lòng cung cấp nhà hàng cần gỡ bỏ."
    );
  }

  if (normalizedIds.length) {
    const restaurants = await restaurantModel.findByIds(normalizedIds);
    if (restaurants.length !== normalizedIds.length) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Một hoặc nhiều nhà hàng không tồn tại."
      );
    }
  }

  const updatedUser = await userModel.updateManagedRestaurants(
    targetUserId,
    normalizedIds,
    { mode }
  );

  if (!updatedUser) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy người dùng.");
  }

  return userModel.sanitizeUser(updatedUser);
};

export const userService = {
  getProfile,
  updateProfile,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  markDefaultAddress,
  updateManagedRestaurants
};

