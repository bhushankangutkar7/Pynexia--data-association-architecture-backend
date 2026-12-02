import express from "express";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from "../controllers/ProductController.js";
import authenticate from "../middlewares/authenticate.js";
import validateRequest from "../middlewares/validateRequest.js";
import {
  createProductSchema,
  updateProductSchema,
} from "../validators/schemas.js";

const productRoutes = express.Router();

productRoutes.use(authenticate);
productRoutes.get("/", listProducts);
productRoutes.get("/:id", getProduct);
productRoutes.post("/", validateRequest(createProductSchema), createProduct);
productRoutes.patch("/:id", validateRequest(updateProductSchema), updateProduct);
productRoutes.delete("/:id", deleteProduct);

export default productRoutes;
