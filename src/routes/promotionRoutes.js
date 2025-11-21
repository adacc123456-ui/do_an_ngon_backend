import express from "express";
import { promotionController } from "~/controllers/promotionController";

const router = express.Router();

router.get("/", promotionController.listPromotions);
router.post("/validate", promotionController.validatePromotion);

export const promotionRoutes = router;

