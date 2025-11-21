import express from "express";
import { userController } from "~/controllers/userController";
import { AuthenticateToken } from "~/middlewares/authenticateToken";
import { authorizeRoles } from "~/middlewares/authorizeRole";

const router = express.Router();

router.use(AuthenticateToken.authenticateToken);

router.get("/me", userController.getProfile);
router.put("/me", userController.updateProfile);

router.get("/me/addresses", userController.listAddresses);
router.post("/me/addresses", userController.createAddress);
router.put("/me/addresses/:addressId", userController.updateAddress);
router.delete("/me/addresses/:addressId", userController.deleteAddress);
router.patch("/me/addresses/:addressId/default", userController.setDefaultAddress);

router.patch(
  "/:userId/managed-restaurants",
  authorizeRoles("admin"),
  userController.updateManagedRestaurants
);

export const userRoutes = router;

