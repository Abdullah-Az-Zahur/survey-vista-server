import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import surveyRoutes from "./routes/surveyRoutes.js";
import surveyResultRoutes from "./routes/surveyResultRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import corsOptions from "./config/corsOptions.js";

const app = express();
const PORT = process.env.PORT || 5000;

// middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

// Routes with prefix
// app.use("/auth", authRoutes);
// app.use("/user", userRoutes);
// app.use("/survey", surveyRoutes);
// app.use("/survey-result", surveyResultRoutes);

// Routes without prefix
app.use(authRoutes);
app.use(userRoutes);
app.use(surveyRoutes);
app.use(surveyResultRoutes);
app.use(paymentRoutes);
app.use(reportRoutes);

// Server
app.get("/", (req, res) => {
  res.send("survey vista start with mvc");
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
