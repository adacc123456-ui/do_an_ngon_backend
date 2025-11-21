import express from "express";
import { restaurantController } from "~/controllers/restaurantController";

const router = express.Router();

router.get("/", restaurantController.searchRestaurants);
router.get("/featured", restaurantController.listFeaturedRestaurants);
router.get("/menu/items", restaurantController.searchMenuItems);
router.get("/menu/categories", restaurantController.listMenuCategories);
router.get("/:restaurantId", restaurantController.getRestaurantDetail);
router.get("/:restaurantId/menu", restaurantController.getRestaurantMenu);
router.get("/:restaurantId/reviews", restaurantController.listRestaurantReviews);

export const restaurantRoutes = router;

