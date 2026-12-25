import { getUserByEmail } from "../models/userModel.js";

export const verifyAdmin = async (req, res, next) => {
  try {
    if (!req.user?.email) {
      return res.status(401).send({ message: "Unauthorized access." });
    }

    const user = await getUserByEmail(req.user.email);
    if (user?.role !== "admin") {
      return res.status(403).send({ message: "Admin access is required." });
    }
    return next();
  } catch (error) {
    console.error("Admin authorization failed:", error);
    return res.status(500).send({ message: "Unable to verify permissions." });
  }
};

export const verifySurveyor = async (req, res, next) => {
  try {
    if (!req.user?.email) {
      return res.status(401).send({ message: "Unauthorized access." });
    }

    const user = await getUserByEmail(req.user.email);
    if (user?.role !== "surveyor") {
      return res.status(403).send({ message: "Surveyor access is required." });
    }
    return next();
  } catch (error) {
    console.error("Surveyor authorization failed:", error);
    return res.status(500).send({ message: "Unable to verify permissions." });
  }
};

export const verifySelfOrAdmin = async (req, res, next) => {
  try {
    const requestedEmail = String(req.params.email || "").toLowerCase();
    if (
      req.user?.email &&
      requestedEmail === String(req.user.email).toLowerCase()
    ) {
      return next();
    }

    const user = req.user?.email
      ? await getUserByEmail(req.user.email)
      : null;
    if (user?.role !== "admin") {
      return res.status(403).send({ message: "You cannot access this account." });
    }
    return next();
  } catch (error) {
    console.error("User authorization failed:", error);
    return res.status(500).send({ message: "Unable to verify permissions." });
  }
};
