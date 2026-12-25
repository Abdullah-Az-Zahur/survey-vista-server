import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;

    if (!token) {
      return res.status(401).send({ message: "Unauthorized access" });
    }

    if (!process.env.ACCESS_TOKEN_SECRET) {
      return res.status(500).send({ message: "Authentication is not configured." });
    }
    req.user = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    return next();
  } catch (error) {
    return res.status(401).send({ message: "Unauthorized access" });
  }
};
