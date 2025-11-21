import express from "express";
import { authRoutes } from "~/routes/authRoutes";
import { userRoutes } from "~/routes/userRoutes";
import { restaurantRoutes } from "~/routes/restaurantRoutes";
import { orderRoutes } from "~/routes/orderRoutes";
import { promotionRoutes } from "~/routes/promotionRoutes";
import { reviewRoutes } from "~/routes/reviewRoutes";
import { vendorRoutes } from "~/routes/vendorRoutes";

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date()
  });
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/restaurants", restaurantRoutes);
router.use("/orders", orderRoutes);
router.use("/promotions", promotionRoutes);
router.use("/reviews", reviewRoutes);
router.use("/vendor", vendorRoutes);

export const APIs = router;
