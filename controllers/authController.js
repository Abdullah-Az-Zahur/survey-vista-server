import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import {
  createPasswordUser,
  ensureUserEmailIndex,
  getUserByEmail,
  getUserForAuthentication,
  saveGoogleUser,
} from "../models/userModel.js";

const publicUser = (user) => ({
  id: user._id.toString(),
  email: user.email,
  displayName: user.displayName || user.name || "",
  photoURL: user.photoURL || "",
  role: user.role || "user",
  status: user.status || "Verified",
  pro: user.pro || "no",
});

const createSession = (user) => {
  if (!process.env.ACCESS_TOKEN_SECRET) {
    throw new Error("ACCESS_TOKEN_SECRET is not configured");
  }

  const token = jwt.sign(
    { sub: user._id.toString(), email: user.email },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "7d" }
  );
  return { token, user: publicUser(user) };
};

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

export const registerWithPassword = async (req, res) => {
  const displayName = String(req.body?.name || "").trim();
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  if (!displayName || !email || typeof password !== "string") {
    return res.status(400).send({ message: "Name, email, and password are required." });
  }
  if (password.length < 8 || password.length > 128) {
    return res.status(400).send({ message: "Password must be 8 to 128 characters." });
  }

  try {
    await ensureUserEmailIndex();
    const existingUser = await getUserForAuthentication(email);
    if (existingUser) {
      return res.status(409).send({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await createPasswordUser({
      email,
      displayName,
      photoURL: String(req.body?.photoURL || ""),
      passwordHash,
      provider: "password",
    });
    return res.status(201).send(createSession(user));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).send({ message: "An account with this email already exists." });
    }
    console.error("Registration failed:", error);
    return res.status(500).send({ message: "Unable to create account." });
  }
};

export const loginWithPassword = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  if (!email || typeof password !== "string") {
    return res.status(400).send({ message: "Email and password are required." });
  }

  try {
    const user = await getUserForAuthentication(email);
    if (user && !user.passwordHash) {
      return res.status(409).send({
        message: "This account predates the sign-in migration. Use its verified Google account or contact support.",
      });
    }
    const passwordMatches =
      user?.passwordHash && (await bcrypt.compare(password, user.passwordHash));

    if (!passwordMatches) {
      return res.status(401).send({ message: "Email or password is incorrect." });
    }
    return res.send(createSession(user));
  } catch (error) {
    console.error("Login failed:", error);
    return res.status(500).send({ message: "Unable to sign in." });
  }
};

export const loginWithGoogle = async (req, res) => {
  const credential = req.body?.credential;
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return res.status(503).send({ message: "Google sign-in is not configured." });
  }
  if (typeof credential !== "string" || !credential) {
    return res.status(400).send({ message: "Google credential is required." });
  }

  let payload;
  try {
    await ensureUserEmailIndex();
    const googleClient = new OAuth2Client(clientId);
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    payload = ticket.getPayload();
    if (!payload?.email || payload.email_verified !== true) {
      return res.status(401).send({ message: "Google account could not be verified." });
    }
  } catch (error) {
    console.error("Google credential verification failed:", error);
    return res.status(401).send({ message: "Google sign-in could not be verified." });
  }

  try {
    const user = await saveGoogleUser({
      email: normalizeEmail(payload.email),
      displayName: payload.name || "",
      photoURL: payload.picture || "",
    });
    return res.send(createSession(user));
  } catch (error) {
    console.error("Unable to save Google account:", error);
    return res.status(500).send({ message: "Unable to complete Google sign-in." });
  }
};

export const getCurrentUser = async (req, res) => {
  try {
    const user = await getUserByEmail(req.user.email);
    if (!user) {
      return res.status(404).send({ message: "User account was not found." });
    }
    return res.send({ user: publicUser(user) });
  } catch (error) {
    console.error("Unable to load current user:", error);
    return res.status(500).send({ message: "Unable to load account." });
  }
};
