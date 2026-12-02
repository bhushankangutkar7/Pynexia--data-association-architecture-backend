import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/UserModel.js";
import HttpError from "../utils/HttpError.js";

const publicUser = (user) => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
});

export const register = async (req, res) => {
  const user = await User.create(req.body);
  res.status(201).json({ user: publicUser(user) });
};

export const login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+password");
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    throw new HttpError(401, "Invalid email or password.");
  }

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "1d" });
  res.json({ token, user: publicUser(user) });
};
