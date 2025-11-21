import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";
import { restaurantModel } from "~/models/restaurantModel";
import { menuItemModel } from "~/models/menuItemModel";
import { reviewModel } from "~/models/reviewModel";
import { MENU_CATEGORIES } from "~/utils/constants";

const searchRestaurants = async (filters) => {
  const queryFilters = {
    search: filters.q || filters.search,
    cuisineTypes: filters.cuisine
      ? filters.cuisine.split(",").map((item) => item.trim())
      : undefined,
    tags: filters.tags
      ? filters.tags.split(",").map((item) => item.trim())
      : undefined,
    priceMin: filters.priceMin ? Number(filters.priceMin) : undefined,
    priceMax: filters.priceMax ? Number(filters.priceMax) : undefined,
    ratingMin: filters.ratingMin ? Number(filters.ratingMin) : undefined,
    distanceMax: filters.distanceMax ? Number(filters.distanceMax) : undefined,
    district: filters.district,
    city: filters.city,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    limit: filters.limit ? Number(filters.limit) : undefined,
    skip:
      filters.page && filters.limit
        ? (Number(filters.page) - 1) * Number(filters.limit)
        : Number(filters.skip) || 0
  };

  return restaurantModel.searchRestaurants(queryFilters);
};

const getRestaurantDetails = async (restaurantId) => {
  const restaurant = await restaurantModel.findById(restaurantId);
  if (!restaurant) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy nhà hàng.");
  }

  return restaurant;
};

const getRestaurantMenu = async (restaurantId, filters = {}) => {
  const restaurant = await restaurantModel.findById(restaurantId);
  if (!restaurant) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy nhà hàng.");
  }

  const [categories, menuItems] = await Promise.all([
    restaurantModel.getCategories(restaurantId),
    menuItemModel.listByRestaurant(restaurantId, {
      category: filters.category,
      availableOnly: filters.availableOnly === "true" || filters.availableOnly === true,
      search: filters.q || filters.search,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder
    })
  ]);

  return {
    restaurant: {
      _id: restaurant._id,
      name: restaurant.name,
      headline: restaurant.headline,
      heroImage: restaurant.heroImage,
      delivery: restaurant.delivery,
      rating: restaurant.rating,
      highlights: restaurant.highlights
    },
    categories,
    menuItems
  };
};

const searchMenuItems = async (filters) => {
  const queryFilters = {
    search: filters.q || filters.search,
    restaurantIds: filters.restaurantIds
      ? filters.restaurantIds.split(",").map((id) => id.trim())
      : undefined,
    category: filters.category || undefined,
    priceMin: filters.priceMin ? Number(filters.priceMin) : undefined,
    priceMax: filters.priceMax ? Number(filters.priceMax) : undefined,
    tags: filters.tags
      ? filters.tags.split(",").map((item) => item.trim())
      : undefined,
    isAvailable:
      filters.isAvailable !== undefined
        ? filters.isAvailable === "true" || filters.isAvailable === true
        : undefined,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    limit: filters.limit ? Number(filters.limit) : undefined,
    skip:
      filters.page && filters.limit
        ? (Number(filters.page) - 1) * Number(filters.limit)
        : Number(filters.skip) || 0
  };

  const { items, total } = await menuItemModel.searchMenuItems(queryFilters);
  const restaurantIds = [
    ...new Set(items.map((item) => item.restaurantId?.toString()).filter(Boolean))
  ];
  let restaurantMap = new Map();
  if (restaurantIds.length) {
    const restaurants = await restaurantModel.findByIds(restaurantIds);
    // Chỉ lấy restaurants đang nhận đơn
    const acceptingRestaurants = restaurants.filter(
      (r) => r.isAcceptingOrders === true && r.status === "active"
    );
    restaurantMap = new Map(
      acceptingRestaurants.map((restaurant) => [
        restaurant._id.toString(),
        {
          id: restaurant._id,
          name: restaurant.name,
          slug: restaurant.slug,
          address: restaurant.address,
          heroImage: restaurant.heroImage,
          phone: restaurant.phone,
          rating: restaurant.rating || { average: 0, totalReviews: 0 }
        }
      ])
    );
  }

  // Filter items chỉ từ restaurants đang nhận đơn
  const enrichedItems = items
    .filter((item) => restaurantMap.has(item.restaurantId?.toString()))
    .map((item) => {
      const categoryMeta =
        MENU_CATEGORIES.find((category) => category.name === item.category) || null;
      return {
        ...item,
        categoryKey: categoryMeta?.key || null,
        restaurant: restaurantMap.get(item.restaurantId?.toString()) || null
      };
    });

  return { items: enrichedItems, total: enrichedItems.length };
};

const listFeaturedRestaurants = async () => {
  return restaurantModel.listFeaturedRestaurants();
};

const listRestaurantReviews = async (restaurantId, filters = {}) => {
  const restaurant = await restaurantModel.findById(restaurantId);
  if (!restaurant) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy nhà hàng.");
  }

  return reviewModel.findByRestaurant(restaurantId, filters);
};

const getMenuCategories = async () => {
  return MENU_CATEGORIES;
};

export const restaurantService = {
  searchRestaurants,
  getRestaurantDetails,
  getRestaurantMenu,
  searchMenuItems,
  listFeaturedRestaurants,
  listRestaurantReviews,
  getMenuCategories
};

