import { ObjectId } from "mongodb";
import client from "../config/db.js";
const surveyCollection = client.db("survey1DB").collection("survey");

export const getAllSurveys = async () => {
  return await surveyCollection
    .find({
      $or: [{ status: { $exists: false } }, { status: { $ne: "unpublish" } }],
    })
    .toArray();
};

export const getAllSurveysForAdmin = async () => {
  return await surveyCollection.find().toArray();
};

export const getSurveyById = async (id) => {
  const query = { _id: new ObjectId(id) };
  return await surveyCollection.findOne(query);
};

export const updateSurveyById = async (id, updateData) => {
  const filter = { _id: new ObjectId(id) };
  const updateDoc = {
    $set: {
      title: updateData.title,
      description: updateData.description,
      category: updateData.category,
      deadline: updateData.deadline,
      ...(Array.isArray(updateData.questions)
        ? { questions: updateData.questions }
        : {}),
    },
  };
  return await surveyCollection.updateOne(filter, updateDoc);
};

export const updateSurveyModeration = async (id, status, feedback) => {
  const filter = { _id: new ObjectId(id) };
  return surveyCollection.updateOne(filter, {
    $set: {
      status,
      ...(status === "unpublish"
        ? { feedback, unpublishedAt: new Date() }
        : { feedback: "", unpublishedAt: null }),
    },
  });
};

export const getPaginatedSurveys = async (query, options, size, page) => {
  return await surveyCollection
    .find(
      {
        ...query,
        $or: [
          { status: { $exists: false } },
          { status: { $ne: "unpublish" } },
        ],
      },
      options
    )
    .skip(page * size)
    .limit(size)
    .toArray();
};

export const getSurveyCount = async (query) => {
  return await surveyCollection.countDocuments({
    ...query,
    $or: [{ status: { $exists: false } }, { status: { $ne: "unpublish" } }],
  });
};

export const createSurvey = async (surveyData) => {
  return await surveyCollection.insertOne(surveyData);
};

export const getSurveysBySurveyorEmail = async (email) => {
  const query = { "surveyor.email": email };
  return await surveyCollection.find(query).toArray();
};

export const deleteSurveyById = async (id) => {
  const query = { _id: new ObjectId(id) };
  return await surveyCollection.deleteOne(query);
};

