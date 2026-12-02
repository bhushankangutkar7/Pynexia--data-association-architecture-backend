import express from "express";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "../controllers/CategoryController.js";
import authenticate from "../middlewares/authenticate.js";
import validateRequest from "../middlewares/validateRequest.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "../validators/schemas.js";

const categoryRoutes = express.Router();

categoryRoutes.use(authenticate);
categoryRoutes.get("/", listCategories);
categoryRoutes.get("/:id", getCategory);
categoryRoutes.post("/", validateRequest(createCategorySchema), createCategory);
categoryRoutes.patch("/:id", validateRequest(updateCategorySchema), updateCategory);
categoryRoutes.delete("/:id", deleteCategory);

export default categoryRoutes;
