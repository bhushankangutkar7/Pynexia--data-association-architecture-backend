import * as yup from "yup";

const email = yup.string().trim().lowercase().email().required();
const password = yup.string().min(8).required();

export const registerSchema = yup
  .object({
    email,
    password,
    firstName: yup.string().trim().min(2).max(20).required(),
    lastName: yup.string().trim().min(2).max(20).required(),
  })
  .noUnknown();

export const loginSchema = yup
  .object({
    email,
    password: yup.string().required(),
  })
  .noUnknown();

export const updateUserSchema = yup
  .object({
    email: yup.string().trim().lowercase().email(),
    password: yup.string().min(8),
    firstName: yup.string().trim().min(1),
    lastName: yup.string().trim().min(1),
  })
  .noUnknown()
  .test("has-field", "Provide at least one profile field to update.", (value) =>
    Object.values(value ?? {}).some((field) => field !== undefined),
  );

export const createProductSchema = yup
  .object({
    name: yup.string().trim().min(1).required(),
    description: yup.string().trim().min(1).required(),
    price: yup.number().typeError("Price must be a number.").min(0).required(),
    discount: yup
      .number()
      .typeError("Discount must be a number.")
      .min(0)
      .max(100)
      .default(0),
    rating: yup
      .number()
      .typeError("Rating must be a number.")
      .min(0)
      .max(5)
      .default(0),
    categoryId: yup.string().matches(/^[a-f\d]{24}$/i).required(),
  })
  .noUnknown();

export const updateProductSchema = yup
  .object({
    name: yup.string().trim().min(1),
    description: yup.string().trim().min(1),
    price: yup.number().typeError("Price must be a number.").min(0),
    discount: yup.number().typeError("Discount must be a number.").min(0).max(100),
    rating: yup.number().typeError("Rating must be a number.").min(0).max(5),
    categoryId: yup.string().matches(/^[a-f\d]{24}$/i),
  })
  .noUnknown()
  .test("has-field", "Provide at least one product field to update.", (value) =>
    Object.values(value ?? {}).some((field) => field !== undefined),
  );

export const createCategorySchema = yup
  .object({
    name: yup.string().trim().min(1).required(),
    description: yup.string().trim().default(""),
  })
  .noUnknown();

export const updateCategorySchema = yup
  .object({
    name: yup.string().trim().min(1),
    description: yup.string().trim(),
  })
  .noUnknown()
  .test("has-field", "Provide at least one category field to update.", (value) =>
    Object.values(value ?? {}).some((field) => field !== undefined),
  );

const orderItems = yup
  .array()
  .of(
    yup
      .object({
        productId: yup.string().matches(/^[a-f\d]{24}$/i).required(),
        quantity: yup.number().integer().min(1).required(),
      })
      .noUnknown(),
  )
  .min(1)
  .required()
  .test(
    "unique-products",
    "Each product may appear only once in an order.",
    (items) => {
      if (!items || items.some((item) => typeof item?.productId !== "string")) {
        return true;
      }
      return new Set(items.map((item) => item.productId.toLowerCase())).size === items.length;
    },
  );

export const orderSchema = yup
  .object({
    items: orderItems,
  })
  .noUnknown();
