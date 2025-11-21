import { StatusCodes } from "http-status-codes";
import { vendorMenuService } from "~/services/vendorMenuService";
import {
  vendorMenuCreateSchema,
  vendorMenuUpdateSchema
} from "~/validations/menuValidation";

const createMenuItem = async (req, res, next) => {
  try {
    const payload = await vendorMenuCreateSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const menuItem = await vendorMenuService.createMenuItem(req.user.id, payload);
    res.status(StatusCodes.CREATED).json({
      message: "Thêm món thành công.",
      data: menuItem
    });
  } catch (error) {
    next(error);
  }
};

const updateMenuItem = async (req, res, next) => {
  try {
    const payload = await vendorMenuUpdateSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const menuItem = await vendorMenuService.updateMenuItem(
      req.user.id,
      req.params.menuItemId,
      payload
    );
    res.status(StatusCodes.OK).json({
      message: "Cập nhật món thành công.",
      data: menuItem
    });
  } catch (error) {
    next(error);
  }
};

const deleteMenuItem = async (req, res, next) => {
  try {
    await vendorMenuService.deleteMenuItem(req.user.id, req.params.menuItemId);
    res.status(StatusCodes.OK).json({
      message: "Xóa món thành công."
    });
  } catch (error) {
    next(error);
  }
};

const listMenuItems = async (req, res, next) => {
  try {
    const items = await vendorMenuService.listMenuItems(req.user.id, req.query);
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách món thành công.",
      data: items
    });
  } catch (error) {
    next(error);
  }
};

export const vendorMenuController = {
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  listMenuItems
};

