import Category from "../models/CategoryModel.js";
import Product from "../models/ProductModel.js";
import HttpError from "../utils/HttpError.js";

export const listCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().populate("products");
    res.json({ categories });
  } catch (err) {
    console.error(`List Categories error: ${err.name} - ${err.message}`);
    next(err);
  }
};

export const getCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id).populate("products");
    if (!category) {
      throw new HttpError(404, "Category not found.");
    }
    res.json({ category });
  } catch (err) {
    console.error(`Get Category error: ${err.name} - ${err.message}`);
    next(err);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const category = await Category.create(req.body);
    res.status(201).json({ category });
  } catch (err) {
    console.error(`Create Category error: ${err.name} - ${err.message}`);
    next(err);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("products");
    if (!category) {
      throw new HttpError(404, "Category not found.");
    }
    res.json({ category });
  } catch (err) {
    console.error(`Update Category error: ${err.name} - ${err.message}`);
    next(err);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const hasProducts = await Product.exists({ categoryId: req.params.id });
    if (hasProducts) {
      throw new HttpError(409, "A category with products cannot be deleted.");
    }

    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      throw new HttpError(404, "Category not found.");
    }
    res.status(204).end();
  } catch (err) {
    console.error(`Delete Category error: ${err.name} - ${err.message}`);
    next(err);
  }
};
