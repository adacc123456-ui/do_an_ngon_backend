import express from "express";
import { orderController } from "~/controllers/orderController";
import { AuthenticateToken } from "~/middlewares/authenticateToken";

const router = express.Router();

router.use(AuthenticateToken.authenticateToken);

router.post("/", orderController.createOrder);
router.get("/", orderController.listOrders);
router.get("/:orderId", orderController.getOrderDetail);
router.patch("/:orderId/status", orderController.updateOrderStatus);
router.get("/:orderId/timeline", orderController.getOrderTimeline);
router.post("/:orderId/confirm-delivery", orderController.confirmDelivery);

export const orderRoutes = router;

