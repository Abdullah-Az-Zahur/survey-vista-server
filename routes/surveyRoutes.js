import express from "express";
import {
  createSurveyController,
  deleteSurveyByIdController,
  getAllSurveysForAdminController,
  getAllSurveysController,
  getPaginatedSurveysController,
  getSurveyByIdController,
  getSurveyCountController,
  getSurveysBySurveyorEmailController,
  updateSurveyModerationController,
  updateSurveyByIdController,
} from "../controllers/surveyController.js";
import { verifyAdmin, verifySelfOrAdmin, verifySurveyor } from "../middleware/verifyRole.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

// Get request
router.get("/survey", getAllSurveysController);
router.get("/survey/:id", getSurveyByIdController);
router.get("/all-survey", getPaginatedSurveysController);
router.get("/survey-count", getSurveyCountController);
router.get(
  "/admin/surveys",
  verifyToken,
  verifyAdmin,
  getAllSurveysForAdminController
);
router.get(
  "/my-listings/:email",
  verifyToken,
  verifySelfOrAdmin,
  getSurveysBySurveyorEmailController
);

router.patch(
  "/survey/:id",
  verifyToken,
  verifySurveyor,
  updateSurveyByIdController
);
router.patch(
  "/survey/:id/status",
  verifyToken,
  verifyAdmin,
  updateSurveyModerationController
);
router.post("/create", verifyToken, verifySurveyor, createSurveyController);
router.delete(
  "/my-listings/:id",
  verifyToken,
  verifySurveyor,
  deleteSurveyByIdController
);

export default router;
