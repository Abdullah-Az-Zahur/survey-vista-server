import express from "express";
import {
  createPaymentController,
  createPaymentIntentController,
  getAllPaymentsController,
} from "../controllers/paymentController.js";
import { verifyAdmin } from "../middleware/verifyRole.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

// Get request
router.get("/payments", verifyToken, verifyAdmin, getAllPaymentsController);

router.post("/create-payment-intent", verifyToken, createPaymentIntentController);
router.post("/payments", verifyToken, createPaymentController);

export default router;
