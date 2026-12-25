import {
  createSurvey,
  deleteSurveyById,
  getAllSurveys,
  getAllSurveysForAdmin,
  getPaginatedSurveys,
  getSurveyById,
  getSurveyCount,
  getSurveysBySurveyorEmail,
  updateSurveyModeration,
  updateSurveyById,
} from "../models/surveyModel.js";
import { ObjectId } from "mongodb";

export const getAllSurveysController = async (req, res) => {
  try {
    const surveys = await getAllSurveys();
    res.send(surveys);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: "error fetching surveys", error });
  }
};

export const getSurveyByIdController = async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid survey ID." });
    }
    const survey = await getSurveyById(id);

    if (!survey || survey.status === "unpublish") {
      return res.status(404).send({ message: "Survey not found" });
    }
    return res.send(survey);
  } catch (error) {
    console.error("Unable to fetch survey:", error);
    return res.status(500).send({ message: "Unable to fetch survey." });
  }
};

export const updateSurveyByIdController = async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid survey ID." });
    }
    const survey = await getSurveyById(id);
    if (!survey) {
      return res.status(404).send({ message: "Survey not found." });
    }
    if (survey.surveyor?.email !== req.user.email) {
      return res.status(403).send({ message: "You can only update your own surveys." });
    }

    const { title, description, category, deadline } = req.body || {};
    if (!title?.trim() || !description?.trim() || !category || !deadline) {
      return res.status(400).send({ message: "Complete all required survey fields." });
    }
    const parsedDeadline = new Date(deadline);
    if (Number.isNaN(parsedDeadline.getTime()) || parsedDeadline <= new Date()) {
      return res.status(400).send({ message: "Survey deadline must be in the future." });
    }
    const requestedQuestions = Array.isArray(req.body?.questions)
      ? req.body.questions
      : [{ id: "1", title: title.trim() }];
    if (
      requestedQuestions.length < 1 ||
      requestedQuestions.length > 10 ||
      requestedQuestions.some(
        (question) =>
          !String(question?.title || question?.text || "").trim() ||
          String(question.title || question.text).length > 240
      )
    ) {
      return res.status(400).send({ message: "Add 1 to 10 valid survey questions." });
    }
    const questions = requestedQuestions.map((question, index) => {
      const id = String(question.id || index + 1);
      const previous = survey.questions?.find((item) => item.id === id);
      return {
        id,
        title: String(question.title || question.text).trim(),
        yes: Number(previous?.yes) || 0,
        no: Number(previous?.no) || 0,
      };
    });
    const updateData = {
      title: title.trim(),
      description: description.trim(),
      category,
      deadline: parsedDeadline,
      questions,
    };

    const result = await updateSurveyById(id, updateData);

    if (result.matchedCount === 0) {
      return res.status(404).send({ message: "Survey not found" });
    }

    return res.send({ message: "Survey updated successfully", result });
  } catch (error) {
    console.error("Unable to update survey:", error);
    return res.status(500).send({ message: "Unable to update survey." });
  }
};

export const getAllSurveysForAdminController = async (req, res) => {
  try {
    return res.send(await getAllSurveysForAdmin());
  } catch (error) {
    console.error("Unable to fetch surveys for admin:", error);
    return res.status(500).send({ message: "Unable to fetch surveys." });
  }
};

export const updateSurveyModerationController = async (req, res) => {
  const { status, feedback } = req.body || {};
  if (!["publish", "unpublish"].includes(status)) {
    return res.status(400).send({ message: "Invalid survey status." });
  }
  if (status === "unpublish" && !String(feedback || "").trim()) {
    return res.status(400).send({ message: "Feedback is required to unpublish a survey." });
  }
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).send({ message: "Invalid survey ID." });
  }

  try {
    const result = await updateSurveyModeration(
      req.params.id,
      status,
      String(feedback || "").trim()
    );
    if (result.matchedCount === 0) {
      return res.status(404).send({ message: "Survey not found." });
    }
    return res.send({ message: "Survey status updated.", result });
  } catch (error) {
    console.error("Unable to update survey status:", error);
    return res.status(500).send({ message: "Unable to update survey status." });
  }
}

export const getPaginatedSurveysController = async (req, res) => {
  try {
    const size = parseInt(req.query.size) || 10; // Default size
    const page = (parseInt(req.query.page) || 1) - 1; // Default page 1, zero-indexed
    const filter = req.query.filter;
    const sort = req.query.sort;
    const search = req.query.search || "";

    // console.log(`Fetching page ${page + 1}, size ${size}`);

    let query = {
      title: { $regex: search, $options: "i" },
    };

    if (filter) query.category = filter;

    let options = {};
    if (sort) options = { sort: { deadline: sort === "asc" ? 1 : -1 } };

    const result = await getPaginatedSurveys(query, options, size, page);
    res.send(result);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .send({ message: "Error fetching paginated surveys", error });
  }
};

export const getSurveyCountController = async (req, res) => {
  try {
    const filter = req.query.filter;
    const search = req.query.search || "";

    let query = {
      title: { $regex: search, $options: "i" },
    };

    if (filter) query.category = filter;

    const count = await getSurveyCount(query);
    res.send({ count });
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: "Error fetching survey count", error });
  }
};

export const createSurveyController = async (req, res) => {
  try {
    const { title, description, category, deadline, questions } = req.body || {};
    const parsedDeadline = new Date(deadline);
    if (!title?.trim() || !description?.trim() || !category || !deadline) {
      return res.status(400).send({ message: "Complete all required survey fields." });
    }
    if (Number.isNaN(parsedDeadline.getTime()) || parsedDeadline <= new Date()) {
      return res.status(400).send({ message: "Survey deadline must be in the future." });
    }
    const requestedQuestions = Array.isArray(questions)
      ? questions
      : [{ id: "1", title: title.trim() }];
    if (
      requestedQuestions.length < 1 ||
      requestedQuestions.length > 10 ||
      requestedQuestions.some(
        (question) =>
          !String(question?.title || question?.text || "").trim() ||
          String(question.title || question.text).length > 240
      )
    ) {
      return res.status(400).send({ message: "Add 1 to 10 valid survey questions." });
    }
    const cleanQuestions = requestedQuestions.map((question, index) => ({
      id: String(question.id || index + 1),
      title: String(question.title || question.text).trim(),
      yes: 0,
      no: 0,
    }));
    const surveyData = {
      title: title.trim(),
      description: description.trim(),
      category,
      deadline: parsedDeadline,
      questions: cleanQuestions,
      currentTime: new Date(),
      status: "publish",
      yes: 0,
      no: 0,
      surveyor: { email: req.user.email },
    };
    const result = await createSurvey(surveyData);
    return res.status(201).send(result);
  } catch (error) {
    console.error("Unable to save survey:", error);
    return res.status(500).send({ message: "Unable to save survey." });
  }
};

export const getSurveysBySurveyorEmailController = async (req, res) => {
  try {
    const email = req.params.email;
    const result = await getSurveysBySurveyorEmail(email);
    res.send(result);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .send({ message: "Error fetching surveys for surveyor", error });
  }
};

export const deleteSurveyByIdController = async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid survey ID." });
    }
    const survey = await getSurveyById(id);
    if (!survey) {
      return res.status(404).send({ message: "Survey not found." });
    }
    if (survey.surveyor?.email !== req.user.email) {
      return res.status(403).send({ message: "You can only delete your own surveys." });
    }
    const result = await deleteSurveyById(id);
    if (result.deletedCount === 0) {
      return res.status(404).send({ message: "Survey not found" });
    }
    return res.send({ message: "Survey deleted successfully", result });
  } catch (error) {
    console.error("Unable to delete survey:", error);
    return res.status(500).send({ message: "Unable to delete survey." });
  }
};
