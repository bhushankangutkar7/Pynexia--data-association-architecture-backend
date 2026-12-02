import express from "express";
import {
  createOrder,
  deleteOrder,
  getOrder,
  listOrders,
  updateOrder,
} from "../controllers/OrderController.js";
import authenticate from "../middlewares/authenticate.js";
import validateRequest from "../middlewares/validateRequest.js";
import { orderSchema } from "../validators/schemas.js";

const orderRoutes = express.Router();

orderRoutes.use(authenticate);
orderRoutes.get("/", listOrders);
orderRoutes.get("/:id", getOrder);
orderRoutes.post("/", validateRequest(orderSchema), createOrder);
orderRoutes.patch("/:id", validateRequest(orderSchema), updateOrder);
orderRoutes.delete("/:id", deleteOrder);

export default orderRoutes;
