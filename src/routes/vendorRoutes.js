import express from "express";
import { vendorOrderController } from "~/controllers/vendorOrderController";
import { vendorMenuController } from "~/controllers/vendorMenuController";
import { vendorRestaurantController } from "~/controllers/vendorRestaurantController";
import { AuthenticateToken } from "~/middlewares/authenticateToken";

const router = express.Router();

router.use(AuthenticateToken.authenticateToken);

// Order management
router.get("/orders", vendorOrderController.listOrders);
router.patch("/orders/:orderId/status", vendorOrderController.updateOrderStatus);
router.patch(
  "/orders/:orderId/estimate",
  vendorOrderController.updateDeliveryEstimate
);

// Menu management
router.get("/menu-items", vendorMenuController.listMenuItems);
router.post("/menu-items", vendorMenuController.createMenuItem);
router.put("/menu-items/:menuItemId", vendorMenuController.updateMenuItem);
router.delete("/menu-items/:menuItemId", vendorMenuController.deleteMenuItem);

// Restaurant settings
router.patch(
  "/restaurants/:restaurantId/accepting-orders",
  vendorRestaurantController.toggleAcceptingOrders
);

export const vendorRoutes = router;

