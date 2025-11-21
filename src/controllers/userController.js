import { StatusCodes } from "http-status-codes";
import { userService } from "~/services/userService";
import {
  addressCreateSchema,
  addressUpdateSchema,
  profileUpdateSchema,
  managedRestaurantsUpdateSchema
} from "~/validations/userValidation";

const getProfile = async (req, res, next) => {
  try {
    const profile = await userService.getProfile(req.user.id);
    res.status(StatusCodes.OK).json({
      message: "Lấy thông tin người dùng thành công.",
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const payload = await profileUpdateSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const profile = await userService.updateProfile(req.user.id, payload);
    res.status(StatusCodes.OK).json({
      message: "Cập nhật thông tin tài khoản thành công.",
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

const listAddresses = async (req, res, next) => {
  try {
    const addresses = await userService.listAddresses(req.user.id);
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách địa chỉ thành công.",
      data: addresses
    });
  } catch (error) {
    next(error);
  }
};

const createAddress = async (req, res, next) => {
  try {
    const payload = await addressCreateSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const address = await userService.createAddress(req.user.id, payload);
    res.status(StatusCodes.CREATED).json({
      message: "Thêm địa chỉ mới thành công.",
      data: address
    });
  } catch (error) {
    next(error);
  }
};

const updateAddress = async (req, res, next) => {
  try {
    const payload = await addressUpdateSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const address = await userService.updateAddress(
      req.user.id,
      req.params.addressId,
      payload
    );
    res.status(StatusCodes.OK).json({
      message: "Cập nhật địa chỉ thành công.",
      data: address
    });
  } catch (error) {
    next(error);
  }
};

const deleteAddress = async (req, res, next) => {
  try {
    await userService.deleteAddress(req.user.id, req.params.addressId);
    res.status(StatusCodes.OK).json({
      message: "Xóa địa chỉ thành công."
    });
  } catch (error) {
    next(error);
  }
};

const setDefaultAddress = async (req, res, next) => {
  try {
    await userService.markDefaultAddress(req.user.id, req.params.addressId);
    res.status(StatusCodes.OK).json({
      message: "Cập nhật địa chỉ mặc định thành công."
    });
  } catch (error) {
    next(error);
  }
};

const updateManagedRestaurants = async (req, res, next) => {
  try {
    const payload = await managedRestaurantsUpdateSchema.validateAsync(
      req.body,
      {
        abortEarly: false
      }
    );
    const data = await userService.updateManagedRestaurants(
      req.params.userId,
      payload
    );
    res.status(StatusCodes.OK).json({
      message: "Cập nhật danh sách nhà hàng quản lý thành công.",
      data
    });
  } catch (error) {
    next(error);
  }
};

export const userController = {
  getProfile,
  updateProfile,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  updateManagedRestaurants
};

