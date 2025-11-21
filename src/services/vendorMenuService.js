import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";
import { userModel } from "~/models/userModel";
import { restaurantModel } from "~/models/restaurantModel";
import { menuItemModel } from "~/models/menuItemModel";
import { slugify } from "~/utils/formatters";
import { MENU_CATEGORIES } from "~/utils/constants";

const normalizeCategory = (value) => {
  if (!value) return "";
  const lower = value.trim().toLowerCase();
  const matched = MENU_CATEGORIES.find(
    (category) =>
      category.key.toLowerCase() === lower || category.name.toLowerCase() === lower
  );
  return matched ? matched.name : value;
};

const ensureVendorRestaurant = async (userId, requestedRestaurantId) => {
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
  let targetId = requestedRestaurantId;
  if (targetId) {
    targetId = targetId.toString();
    if (!managedIds.includes(targetId)) {
      throw new ApiError(
        StatusCodes.FORBIDDEN,
        "Bạn không có quyền quản lý nhà hàng này."
      );
    }
  } else {
    [targetId] = managedIds;
  }

  const restaurant = await restaurantModel.findById(targetId);
  if (!restaurant) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy nhà hàng.");
  }

  return { vendor, restaurantId: targetId, restaurant };
};

const createMenuItem = async (userId, payload) => {
  const { restaurantId } = await ensureVendorRestaurant(userId, payload.restaurantId);

  const slugSuffix = Date.now().toString(36);
  const baseSlug = slugify(payload.name);
  const slug = `${baseSlug}-${slugSuffix}`;

  const newItem = await menuItemModel.createMenuItem({
    restaurantId,
    name: payload.name,
    slug,
    description: payload.description,
    category: normalizeCategory(payload.category),
    price: payload.price,
    currency: payload.currency,
    isAvailable: payload.isAvailable,
    imageUrl: payload.imageUrl,
    tags: payload.tags,
    spiceLevel: payload.spiceLevel,
    options: payload.options,
    addons: payload.addons
  });

  return newItem;
};

const updateMenuItem = async (userId, menuItemId, payload) => {
  const menuItem = await menuItemModel.findById(menuItemId);
  if (!menuItem) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy món ăn.");
  }

  const { restaurantId } = await ensureVendorRestaurant(
    userId,
    menuItem.restaurantId.toString()
  );

  const updatePayload = {};
  if (payload.name !== undefined) updatePayload.name = payload.name;
  if (payload.description !== undefined) updatePayload.description = payload.description;
  if (payload.category !== undefined)
    updatePayload.category = normalizeCategory(payload.category);
  if (payload.price !== undefined) updatePayload.price = payload.price;
  if (payload.currency !== undefined) updatePayload.currency = payload.currency;
  if (payload.isAvailable !== undefined)
    updatePayload.isAvailable = payload.isAvailable;
  if (payload.imageUrl !== undefined) updatePayload.imageUrl = payload.imageUrl;
  if (payload.tags !== undefined) updatePayload.tags = payload.tags;
  if (payload.spiceLevel !== undefined) updatePayload.spiceLevel = payload.spiceLevel;
  if (payload.options !== undefined) updatePayload.options = payload.options;
  if (payload.addons !== undefined) updatePayload.addons = payload.addons;
  if (payload.position !== undefined) updatePayload.position = payload.position;

  const updatedItem = await menuItemModel.updateMenuItem(menuItemId, updatePayload);
  return updatedItem;
};

const deleteMenuItem = async (userId, menuItemId) => {
  const menuItem = await menuItemModel.findById(menuItemId);
  if (!menuItem) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy món ăn.");
  }

  await ensureVendorRestaurant(userId, menuItem.restaurantId.toString());

  const deleted = await menuItemModel.deleteMenuItem(menuItemId);
  if (!deleted) {
    throw new ApiError(
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Không thể xóa món ăn. Vui lòng thử lại."
    );
  }

  return true;
};

const listMenuItems = async (userId, filters = {}) => {
  const { restaurantId } = await ensureVendorRestaurant(
    userId,
    filters.restaurantId
  );

  const items = await menuItemModel.listByRestaurant(restaurantId, {
    category: filters.category,
    availableOnly: filters.availableOnly === "true",
    search: filters.search || filters.q,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder
  });

  return items;
};

export const vendorMenuService = {
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  listMenuItems
};

