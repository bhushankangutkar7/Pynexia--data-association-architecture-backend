import Category from "../models/CategoryModel.js";
import Product from "../models/ProductModel.js";
import HttpError from "../utils/HttpError.js";

export const listCategories = async (req, res) => {
  const categories = await Category.find().populate("products");
  res.json({ categories });
};

export const getCategory = async (req, res) => {
  const category = await Category.findById(req.params.id).populate("products");
  if (!category) {
    throw new HttpError(404, "Category not found.");
  }
  res.json({ category });
};

export const createCategory = async (req, res) => {
  const category = await Category.create(req.body);
  res.status(201).json({ category });
};

export const updateCategory = async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate("products");
  if (!category) {
    throw new HttpError(404, "Category not found.");
  }
  res.json({ category });
};

export const deleteCategory = async (req, res) => {
  const hasProducts = await Product.exists({ categoryId: req.params.id });
  if (hasProducts) {
    throw new HttpError(409, "A category with products cannot be deleted.");
  }

  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) {
    throw new HttpError(404, "Category not found.");
  }
  res.status(204).end();
};
