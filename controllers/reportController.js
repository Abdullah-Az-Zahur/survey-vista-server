import { ObjectId } from "mongodb";
import {
  createSurveyReport,
  findExistingReport,
  getAllReports,
  getReportsByEmail,
} from "../models/reportModel.js";
import { getSurveyById } from "../models/surveyModel.js";

export const createSurveyReportController = async (req, res) => {
  const surveyId = String(req.body?.surveyId || "");
  const reason = String(req.body?.reason || "").trim();

  if (!ObjectId.isValid(surveyId)) {
    return res.status(400).send({ message: "Invalid survey ID." });
  }
  if (!reason || reason.length > 1000) {
    return res.status(400).send({ message: "A report reason of 1 to 1000 characters is required." });
  }

  try {
    const survey = await getSurveyById(surveyId);
    if (!survey || survey.status === "unpublish") {
      return res.status(404).send({ message: "Survey not found." });
    }
    if (await findExistingReport(surveyId, req.user.email)) {
      return res.status(409).send({ message: "You have already reported this survey." });
    }

    const result = await createSurveyReport({
      surveyId: new ObjectId(surveyId),
      surveyTitle: survey.title,
      userEmail: req.user.email,
      reason,
      status: "pending",
      createdAt: new Date(),
    });
    return res.status(201).send({ id: result.insertedId, message: "Report submitted." });
  } catch (error) {
    console.error("Unable to submit survey report:", error);
    return res.status(500).send({ message: "Unable to submit report." });
  }
};

export const getReportsByEmailController = async (req, res) => {
  try {
    return res.send(await getReportsByEmail(req.params.email));
  } catch (error) {
    console.error("Unable to fetch user reports:", error);
    return res.status(500).send({ message: "Unable to fetch reports." });
  }
};

export const getAllReportsController = async (req, res) => {
  try {
    return res.send(await getAllReports());
  } catch (error) {
    console.error("Unable to fetch reports:", error);
    return res.status(500).send({ message: "Unable to fetch reports." });
  }
};
