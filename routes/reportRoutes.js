import express from "express";
import {
  createSurveyReportController,
  getAllReportsController,
  getReportsByEmailController,
} from "../controllers/reportController.js";
import { verifyAdmin, verifySelfOrAdmin } from "../middleware/verifyRole.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

router.post("/reports", verifyToken, createSurveyReportController);
router.get(
  "/reports",
  verifyToken,
  verifyAdmin,
  getAllReportsController
);
router.get(
  "/reports/:email",
  verifyToken,
  verifySelfOrAdmin,
  getReportsByEmailController
);

export default router;
