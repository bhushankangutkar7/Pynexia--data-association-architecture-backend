import assert from "node:assert/strict";
import test from "node:test";
import Category from "../src/models/CategoryModel.js";
import Order from "../src/models/OrderModel.js";
import Product from "../src/models/ProductModel.js";
import User from "../src/models/UserModel.js";
import { orderSchema, registerSchema } from "../src/validators/schemas.js";
import app from "../app.js";

test("models declare the expected ObjectId relationships", () => {
  assert.equal(User.schema.virtuals.orders.options.ref, "Order");
  assert.equal(Order.schema.path("userId").options.ref, "User");
  assert.equal(Order.schema.path("items").schema.path("productId").options.ref, "Product");
  assert.equal(Product.schema.path("categoryId").options.ref, "Category");
  assert.equal(Category.schema.virtuals.products.options.ref, "Product");
});

test("Yup validates registration input and normalizes email", async () => {
  const user = await registerSchema.validate({
    email: "  PERSON@EXAMPLE.COM ",
    password: "long-password",
    firstName: "Ada",
    lastName: "Lovelace",
  });

  assert.equal(user.email, "person@example.com");
});

test("Yup rejects duplicate product lines in an order", async () => {
  const productId = "507f1f77bcf86cd799439011";

  await assert.rejects(
    orderSchema.validate({
      items: [
        { productId, quantity: 1 },
        { productId, quantity: 2 },
      ],
    }),
    /Each product may appear only once/,
  );
});

test("Yup rejects malformed order line items without crashing validation", async () => {
  await assert.rejects(
    orderSchema.validate({ items: [null] }),
    (error) => error.name === "ValidationError",
  );
});

test("health endpoint responds without requiring a database connection", async (context) => {
  const server = app.listen(0);
  context.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once("listening", resolve));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});
