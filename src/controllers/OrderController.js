import Order from "../models/OrderModel.js";
import Product from "../models/ProductModel.js";
import HttpError from "../utils/HttpError.js";

const productPopulation = {
  path: "items.productId",
  select: "name price categoryId",
  populate: { path: "categoryId", select: "name" },
};

const prepareItems = async (items) => {
  const products = await Product.find({
    _id: { $in: items.map((item) => item.productId) },
  });
  const productById = new Map(products.map((product) => [product.id.toLowerCase(), product]));

  if (productById.size !== items.length) {
    throw new HttpError(404, "One or more products were not found.");
  }

  const orderItems = items.map(({ productId, quantity }) => ({
    productId,
    quantity,
    unitPrice: productById.get(productId.toLowerCase()).price,
  }));
  const totalAmount = orderItems.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0,
  );
  return { items: orderItems, totalAmount };
};

export const listOrders = async (req, res) => {
  const orders = await Order.find({ userId: req.user.id })
    .populate("userId", "firstName lastName email")
    .populate(productPopulation);
  res.json({ orders });
};

export const getOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, userId: req.user.id })
    .populate("userId", "firstName lastName email")
    .populate(productPopulation);
  if (!order) {
    throw new HttpError(404, "Order not found.");
  }
  res.json({ order });
};

export const createOrder = async (req, res) => {
  const prepared = await prepareItems(req.body.items);
  const order = await Order.create({ userId: req.user.id, ...prepared });
  await order.populate("userId", "firstName lastName email");
  await order.populate(productPopulation);
  res.status(201).json({ order });
};

export const updateOrder = async (req, res) => {
  const prepared = await prepareItems(req.body.items);
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    prepared,
    { new: true, runValidators: true },
  )
    .populate("userId", "firstName lastName email")
    .populate(productPopulation);
  if (!order) {
    throw new HttpError(404, "Order not found.");
  }
  res.json({ order });
};

export const deleteOrder = async (req, res) => {
  const order = await Order.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.id,
  });
  if (!order) {
    throw new HttpError(404, "Order not found.");
  }
  res.status(204).end();
};
