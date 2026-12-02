import "dotenv/config";
import cors from "cors";
import express from "express";
import DBConnect from "./src/config/DBConnect.js";
import helmet from "helmet";
import { pathToFileURL } from "node:url";
import authRoutes from "./src/routes/AuthRoutes.js";
import categoryRoutes from "./src/routes/CategoryRoutes.js";
import orderRoutes from "./src/routes/OrderRoutes.js";
import productRoutes from "./src/routes/ProductRoutes.js";
import userRoutes from "./src/routes/UserRoutes.js";
import globalErrorHandler from "./src/middlewares/GlobalErrorHandler.js";
import { PORT } from "./src/config/Constants.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found." });
});

app.use(globalErrorHandler);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  DBConnect()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server is running on PORT: ${PORT}`);
      });
    })
    .catch((err) => {
      console.error(`Server startup failed: ${err.message}`);
      process.exitCode = 1;
    });
}

export default app;
