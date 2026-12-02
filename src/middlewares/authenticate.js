import jwt from "jsonwebtoken";
import User from "../models/UserModel.js";
import HttpError from "../utils/HttpError.js";

const authenticate = async (req, res, next) => {
  const authorization = req.get("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    return next(new HttpError(401, "A bearer token is required."));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (typeof payload === "string" || typeof payload.sub !== "string") {
      throw new HttpError(401, "Invalid authentication token.");
    }

    const user = await User.findById(payload.sub).select("_id");
    if (!user) {
      throw new HttpError(401, "The account for this token no longer exists.");
    }

    req.user = { id: user.id };
    next();
  } catch (error) {
    if (error instanceof HttpError) {
      return next(error);
    }
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return next(new HttpError(401, "Invalid or expired authentication token."));
    }
    next(error);
  }
};

export default authenticate;
