import { StatusCodes } from "http-status-codes";
import { restaurantService } from "~/services/restaurantService";

const searchRestaurants = async (req, res, next) => {
  try {
    const result = await restaurantService.searchRestaurants(req.query);
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách nhà hàng thành công.",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const getRestaurantDetail = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.getRestaurantDetails(
      req.params.restaurantId
    );
    res.status(StatusCodes.OK).json({
      message: "Lấy thông tin nhà hàng thành công.",
      data: restaurant
    });
  } catch (error) {
    next(error);
  }
};

const getRestaurantMenu = async (req, res, next) => {
  try {
    const menu = await restaurantService.getRestaurantMenu(
      req.params.restaurantId,
      req.query
    );
    res.status(StatusCodes.OK).json({
      message: "Lấy thực đơn nhà hàng thành công.",
      data: menu
    });
  } catch (error) {
    next(error);
  }
};

const searchMenuItems = async (req, res, next) => {
  try {
    const dishes = await restaurantService.searchMenuItems(req.query);
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách món ăn thành công.",
      data: dishes
    });
  } catch (error) {
    next(error);
  }
};

const listFeaturedRestaurants = async (req, res, next) => {
  try {
    const restaurants = await restaurantService.listFeaturedRestaurants();
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách nhà hàng nổi bật thành công.",
      data: restaurants
    });
  } catch (error) {
    next(error);
  }
};

const listRestaurantReviews = async (req, res, next) => {
  try {
    const reviews = await restaurantService.listRestaurantReviews(
      req.params.restaurantId,
      req.query
    );
    res.status(StatusCodes.OK).json({
      message: "Lấy danh sách đánh giá thành công.",
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

const listMenuCategories = async (req, res, next) => {
  try {
    const categories = await restaurantService.getMenuCategories();
    res.status(StatusCodes.OK).json({
      message: "Lấy danh mục món ăn thành công.",
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

export const restaurantController = {
  searchRestaurants,
  getRestaurantDetail,
  getRestaurantMenu,
  searchMenuItems,
  listFeaturedRestaurants,
  listRestaurantReviews,
  listMenuCategories
};

