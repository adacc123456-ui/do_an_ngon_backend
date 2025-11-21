import express from "express";
import { authController } from "~/controllers/authController";
import { AuthenticateToken } from "~/middlewares/authenticateToken";

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/refresh", authController.refreshToken);
router.post("/forgot-password", authController.requestPasswordReset);
router.post("/reset-password", authController.resetPassword);
router.post("/verification/request", authController.requestEmailVerification);
router.post("/verification/confirm", authController.confirmEmailVerification);
router.post(
  "/logout",
  AuthenticateToken.authenticateToken,
  authController.logout
);

export const authRoutes = router;

