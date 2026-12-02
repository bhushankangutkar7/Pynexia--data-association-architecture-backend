import Order from "../models/OrderModel.js";
import User from "../models/UserModel.js";
import HttpError from "../utils/HttpError.js";

export const getMe = async (req, res) => {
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
};

export const updateMe = async (req, res) => {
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
};

export const deleteMe = async (req, res) => {
  const hasOrders = await Order.exists({ userId: req.user.id });
  if (hasOrders) {
    throw new HttpError(409, "Delete or resolve this user's orders before deleting the account.");
  }

  const user = await User.findByIdAndDelete(req.user.id);
  if (!user) {
    throw new HttpError(404, "User not found.");
  }
  res.status(204).end();
};
