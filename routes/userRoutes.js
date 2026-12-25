import express from "express";
import {
  getAllUsersController,
  getUserByEmailController,
  saveUserController,
  updateUserRoleController,
} from "../controllers/userController.js";
import { verifyAdmin, verifySelfOrAdmin } from "../middleware/verifyRole.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

router.get("/users", verifyToken, verifyAdmin, getAllUsersController);
router.get(
  "/user/:email",
  verifyToken,
  verifySelfOrAdmin,
  getUserByEmailController
);

router.put("/user", verifyToken, saveUserController);

router.patch(
  "/users/update/:email",
  verifyToken,
  verifyAdmin,
  updateUserRoleController
);

export default router;
