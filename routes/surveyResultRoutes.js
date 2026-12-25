import express from "express";
import {
  getAllSurveyResultsController,
  getSurveyResponsesBySurveyIdController,
  getSurveyResultByEmailController,
  updateSurveyResultController,
} from "../controllers/surveyResultController.js";
import { verifyAdmin, verifySelfOrAdmin } from "../middleware/verifyRole.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

// Get request
router.get(
  "/all-survey-result",
  verifyToken,
  verifyAdmin,
  getAllSurveyResultsController
);
router.get(
  "/survey-result/:email",
  verifyToken,
  verifySelfOrAdmin,
  getSurveyResultByEmailController
);
router.get(
  "/survey-responses/:surveyId",
  verifyToken,
  getSurveyResponsesBySurveyIdController
);

router.put("/survey-result", verifyToken, updateSurveyResultController);

export default router;
