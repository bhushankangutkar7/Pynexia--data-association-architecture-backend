import Order from "../models/OrderModel.js";
import User from "../models/UserModel.js";
import HttpError from "../utils/HttpError.js";

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: "orders",
      populate: {
        path: "items.productId",
        select: "name price categoryId",
        populate: { path: "categoryId", select: "name" },
      },
    });
    if (!user) {
      throw new HttpError(404, "User not found.");
    }
    res.json({ user });
  } catch (err) {
    console.error(`Get Me error: ${err.name} - ${err.message}`);
    next(err);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      throw new HttpError(404, "User not found.");
    }

    Object.assign(user, req.body);
    await user.save();
    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    });
  } catch (err) {
    console.error(`Update Me error: ${err.name} - ${err.message}`);
    next(err);
  }
};

export const deleteMe = async (req, res, next) => {
  try {
    const hasOrders = await Order.exists({ userId: req.user.id });
    if (hasOrders) {
      throw new HttpError(409, "Delete or resolve this user's orders before deleting the account.");
    }

    const user = await User.findByIdAndDelete(req.user.id);
    if (!user) {
      throw new HttpError(404, "User not found.");
    }
    res.status(204).end();
  } catch (err) {
    console.error(`Delete Me error: ${err.name} - ${err.message}`);
    next(err);
  }
};
