import {
  getAllSurveyResults,
  getSurveyResponsesBySurveyId,
  getSurveyResultByEmail,
  updateSurveyResult,
} from "../models/surveyResultModel.js";
import { getSurveyById } from "../models/surveyModel.js";
import { getUserByEmail } from "../models/userModel.js";
import { ObjectId } from "mongodb";

export const getAllSurveyResultsController = async (req, res) => {
  try {
    return res.send(await getAllSurveyResults());
  } catch (error) {
    console.error("Unable to fetch survey responses:", error);
    return res.status(500).send({ message: "Unable to fetch survey responses." });
  }
};

export const updateSurveyResultController = async (req, res) => {
  const surveyId = String(req.body?.surveyId || "");
  const comment = String(req.body?.comment || "").trim();

  if (!surveyId) {
    return res.status(400).send({ message: "A survey is required." });
  }
  if (!ObjectId.isValid(surveyId)) {
    return res.status(400).send({ message: "Invalid survey ID." });
  }
  if (comment.length > 1000) {
    return res.status(400).send({ message: "Comments must be 1000 characters or fewer." });
  }

  try {
    const [survey, user] = await Promise.all([
      getSurveyById(surveyId),
      getUserByEmail(req.user.email),
    ]);
    if (!survey || survey.status === "unpublish") {
      return res.status(404).send({ message: "Survey not found." });
    }
    if (survey.deadline && new Date(survey.deadline) <= new Date()) {
      return res.status(409).send({ message: "The survey deadline has passed." });
    }
    if (!user) {
      return res.status(404).send({ message: "User account was not found." });
    }
    if (comment && user.role !== "pro-user" && user.pro !== "yes") {
      return res.status(403).send({ message: "Pro membership is required to comment." });
    }

    const surveyQuestions = survey.questions?.length
      ? survey.questions
      : [{ id: "1", title: survey.title }];
    const submittedAnswers = Array.isArray(req.body?.answers)
      ? req.body.answers
      : [{ questionId: surveyQuestions[0].id, selectedValue: req.body?.selectedValue }];
    if (
      submittedAnswers.length !== surveyQuestions.length ||
      submittedAnswers.some(
        (answer) =>
          !["yes", "no"].includes(
            String(answer?.selectedValue || "").toLowerCase()
          )
      )
    ) {
      return res.status(400).send({ message: "Answer every survey question with Yes or No." });
    }

    const answers = surveyQuestions.map((question) => {
      const answer = submittedAnswers.find(
        (item) => String(item.questionId) === String(question.id)
      );
      return {
        questionId: String(question.id),
        question: question.title || question.text || survey.title,
        selectedValue:
          String(answer?.selectedValue).toLowerCase() === "yes" ? "Yes" : "No",
      };
    });
    if (answers.some((answer) => !submittedAnswers.some(
      (item) => String(item.questionId) === answer.questionId
    ))) {
      return res.status(400).send({ message: "Answer every survey question." });
    }

    const result = await updateSurveyResult({
      surveyId,
      title: survey.title,
      category: survey.category,
      userEmail: req.user.email,
      userName: user.displayName || user.name || "",
      selectedValue: answers.length === 1 ? answers[0].selectedValue : "Multiple",
      answers,
      comment,
    });
    return res.status(201).send(result);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).send({ message: "You have already responded to this survey." });
    }
    if (error.code === "INVALID_SURVEY_ID") {
      return res.status(400).send({ message: error.message });
    }
    if (error.code === "SURVEY_CLOSED") {
      return res.status(409).send({ message: error.message });
    }
    if (error.code === "SURVEY_UNAVAILABLE") {
      return res.status(404).send({ message: error.message });
    }
    console.error("Unable to submit survey response:", error);
    return res.status(500).send({ message: "Unable to submit your response." });
  }
};

export const getSurveyResultByEmailController = async (req, res) => {
  try {
    return res.send(await getSurveyResultByEmail(req.params.email));
  } catch (error) {
    console.error("Unable to fetch user responses:", error);
    return res.status(500).send({ message: "Unable to fetch responses." });
  }
};

export const getSurveyResponsesBySurveyIdController = async (req, res) => {
  const surveyId = req.params.surveyId;
  if (!ObjectId.isValid(surveyId)) {
    return res.status(400).send({ message: "Invalid survey ID." });
  }

  try {
    const [survey, user] = await Promise.all([
      getSurveyById(surveyId),
      getUserByEmail(req.user.email),
    ]);
    if (!survey) {
      return res.status(404).send({ message: "Survey not found." });
    }
    if (
      survey.surveyor?.email !== req.user.email &&
      user?.role !== "admin"
    ) {
      return res.status(403).send({ message: "You cannot view these responses." });
    }
    return res.send(await getSurveyResponsesBySurveyId(surveyId));
  } catch (error) {
    console.error("Unable to fetch survey responses:", error);
    return res.status(500).send({ message: "Unable to fetch responses." });
  }
};
