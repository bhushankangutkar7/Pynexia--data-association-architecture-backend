import express from "express";
import { login, register } from "../controllers/AuthController.js";
import validateRequest from "../middlewares/validateRequest.js";
import { loginSchema, registerSchema } from "../validators/schemas.js";

const authRoutes = express.Router();

authRoutes.post("/register", validateRequest(registerSchema), register);
authRoutes.post("/login", validateRequest(loginSchema), login);

export default authRoutes;
