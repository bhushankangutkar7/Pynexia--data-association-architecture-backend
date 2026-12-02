import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/UserModel.js";
import HttpError from "../utils/HttpError.js";
import { JWT_EXPIRES_IN, JWT_SECRET } from "../config/Constants.js";

const publicUser = (user) => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
});

export const register = async (req, res, next) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    console.error(`Register error: ${err.name} - ${err.message}`);
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new HttpError(401, "Invalid credentials");
    }

    const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error(`Login error: ${err.name} - ${err.message}`);
    next(err);
  }
};