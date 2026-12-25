import { ObjectId } from "mongodb";
import client from "../config/db.js";

const reportsCollection = client.db("survey1DB").collection("reports");

export const createSurveyReport = async (report) => {
  return reportsCollection.insertOne(report);
};

export const getReportsByEmail = async (email) => {
  return reportsCollection
    .find({ userEmail: email })
    .sort({ createdAt: -1 })
    .toArray();
};

export const getAllReports = async () => {
  return reportsCollection.find().sort({ createdAt: -1 }).toArray();
};

export const findExistingReport = async (surveyId, email) => {
  return reportsCollection.findOne({ surveyId: new ObjectId(surveyId), userEmail: email });
};
