import express from "express";
import {
  getCurrentUser,
  loginWithGoogle,
  loginWithPassword,
  registerWithPassword,
} from "../controllers/authController.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

router.post("/auth/register", registerWithPassword);
router.post("/auth/login", loginWithPassword);
router.post("/auth/google", loginWithGoogle);
router.get("/auth/me", verifyToken, getCurrentUser);

export default router;
