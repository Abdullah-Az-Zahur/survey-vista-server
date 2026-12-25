import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import surveyRoutes from "./routes/surveyRoutes.js";
import surveyResultRoutes from "./routes/surveyResultRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import corsOptions from "./config/corsOptions.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

app.use(authRoutes);
app.use(userRoutes);
app.use(surveyRoutes);
app.use(surveyResultRoutes);
app.use(paymentRoutes);
app.use(reportRoutes);

app.get("/", (req, res) => {
  res.send("survey vista start");
});

app.listen(port, () => {
  console.log(`survey vista is running on port ${port}`);
});
