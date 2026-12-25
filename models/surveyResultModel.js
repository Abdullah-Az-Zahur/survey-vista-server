import { ObjectId } from "mongodb";
import client from "../config/db.js";

const surveyResultCollection = client
  .db("survey1DB")
  .collection("surveyResult");
const surveyCollection = client.db("survey1DB").collection("survey");

let responseIndexPromise;

const ensureResponseIndex = () => {
  if (!responseIndexPromise) {
    responseIndexPromise = surveyResultCollection.createIndex(
      { userEmail: 1, surveyId: 1 },
      {
        unique: true,
        partialFilterExpression: {
          userEmail: { $type: "string" },
          surveyId: { $type: "string" },
        },
      }
    );
  }
  return responseIndexPromise;
};

export const getAllSurveyResults = async () => {
  return surveyResultCollection.find().sort({ createdAt: -1 }).toArray();
};

export const updateSurveyResult = async (response) => {
  if (!ObjectId.isValid(response.surveyId)) {
    const error = new Error("Invalid survey ID.");
    error.code = "INVALID_SURVEY_ID";
    throw error;
  }

  await ensureResponseIndex();
  const surveyId = new ObjectId(response.surveyId);
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const survey = await surveyCollection.findOne(
        { _id: surveyId },
        { session }
      );
      if (!survey || survey.status === "unpublish") {
        const error = new Error("Survey is not available.");
        error.code = "SURVEY_UNAVAILABLE";
        throw error;
      }
      if (survey.deadline && new Date(survey.deadline) <= new Date()) {
        const error = new Error("The survey deadline has passed.");
        error.code = "SURVEY_CLOSED";
        throw error;
      }

      await surveyResultCollection.insertOne(
        { ...response, createdAt: new Date() },
        { session }
      );
      const answers = response.answers?.length
        ? response.answers
        : [{ selectedValue: response.selectedValue }];
      const yesCount = answers.filter(
        (answer) => answer.selectedValue === "Yes"
      ).length;
      const noCount = answers.length - yesCount;
      const update = await surveyCollection.updateOne(
        { _id: surveyId },
        { $inc: { yes: yesCount, no: noCount } },
        { session }
      );
      if (update.matchedCount !== 1) {
        const error = new Error("Survey is not available.");
        error.code = "SURVEY_UNAVAILABLE";
        throw error;
      }

      for (const answer of answers) {
        if (!answer.questionId) continue;
        const field = answer.selectedValue === "Yes" ? "yes" : "no";
        await surveyCollection.updateOne(
          { _id: surveyId },
          { $inc: { [`questions.$[question].${field}`]: 1 } },
          {
            arrayFilters: [{ "question.id": answer.questionId }],
            session,
          }
        );
      }
    });
    return { acknowledged: true };
  } finally {
    await session.endSession();
  }
};

export const getSurveyResultByEmail = async (email) => {
  return surveyResultCollection
    .find({ userEmail: email })
    .sort({ createdAt: -1 })
    .toArray();
};

export const getSurveyResponsesBySurveyId = async (surveyId) => {
  return surveyResultCollection
    .find({ surveyId })
    .sort({ createdAt: -1 })
    .toArray();
};
