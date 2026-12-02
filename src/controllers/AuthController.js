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

export const login = async ( req, res, next ) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({email}).select("+password");
    
    if (!user) {
      throw new HttpError(404, "Admin not found");
    };

    const isPasswordMatched = await comparePassword(password, user.password);

    if (!isPasswordMatched) {
      throw new HttpError(401, "Invalid credentials");
    };

    const tokenPayload = {
      _id: user._id,
      emId: user.emId,
    };

    const token = generateToken(tokenPayload);

    const empResponse = user.toObject ? user.toObject() : user.toJSON();
    delete empResponse.password;
    delete empResponse.deletedAt;
    delete empResponse?.id;

    return res.status(200).json({
      status: 200,
      success: true,
      message: "Admin logged in sucessfully",
      access_token: token,
      data: empResponse,
    });

  } catch(err) {
    console.error(`Login error: ${err.name} - ${err.message}`);
    next(err);
  };
};