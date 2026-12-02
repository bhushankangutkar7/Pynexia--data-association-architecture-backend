import Category from "../models/CategoryModel.js";
import Order from "../models/OrderModel.js";
import Product from "../models/ProductModel.js";
import HttpError from "../utils/HttpError.js";

export const listProducts = async (req, res) => {
  const products = await Product.find().populate("categoryId", "name description");
  res.json({ products });
};

export const getProduct = async (req, res) => {
  const product = await Product.findById(req.params.id).populate(
    "categoryId",
    "name description",
  );
  if (!product) {
    throw new HttpError(404, "Product not found.");
  }
  res.json({ product });
};

export const createProduct = async (req, res) => {
  const categoryExists = await Category.exists({ _id: req.body.categoryId });
  if (!categoryExists) {
    throw new HttpError(404, "Category not found.");
  }
  const product = await Product.create(req.body);
  await product.populate("categoryId", "name description");
  res.status(201).json({ product });
};

export const updateProduct = async (req, res) => {
  if (req.body.categoryId) {
    const categoryExists = await Category.exists({ _id: req.body.categoryId });
    if (!categoryExists) {
      throw new HttpError(404, "Category not found.");
    }
  }
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate("categoryId", "name description");
  if (!product) {
    throw new HttpError(404, "Product not found.");
  }
  res.json({ product });
};

export const deleteProduct = async (req, res) => {
  const isOrdered = await Order.exists({ "items.productId": req.params.id });
  if (isOrdered) {
    throw new HttpError(409, "A product in an order cannot be deleted.");
  }

  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    throw new HttpError(404, "Product not found.");
  }
  res.status(204).end();
};
