import express from "express";
import { reviewController } from "~/controllers/reviewController";
import { AuthenticateToken } from "~/middlewares/authenticateToken";

const router = express.Router();

router.get("/restaurants/:restaurantId", reviewController.listRestaurantReviews);
router.get("/menu-items/:menuItemId", reviewController.listMenuItemReviews);

router.use(AuthenticateToken.authenticateToken);

router.get("/me", reviewController.listMyReviews);
router.post("/", reviewController.createReview);

export const reviewRoutes = router;

