import express from "express";
import { deleteMe, getMe, updateMe } from "../controllers/UserController.js";
import authenticate from "../middlewares/authenticate.js";
import validateRequest from "../middlewares/validateRequest.js";
import { updateUserSchema } from "../validators/schemas.js";

const userRoutes = express.Router();

userRoutes.use(authenticate);
userRoutes.get("/me", getMe);
userRoutes.patch("/me", validateRequest(updateUserSchema), updateMe);
userRoutes.delete("/me", deleteMe);

export default userRoutes;
