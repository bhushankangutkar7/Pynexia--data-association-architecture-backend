# Data Association Architecture API

A REST API for managing users, product categories, products, and customer orders with Express, MongoDB, and Mongoose. MongoDB stores references between documents, and Mongoose `populate()` retrieves associated records.

## Features

- Mongoose models for users, orders, products, and categories
- One-to-many relationships: user → orders, category → products
- Order line items associate products with quantities and a price snapshot
- Yup validation on request bodies
- Password hashing with bcrypt and bearer-token authentication with JWT
- CRUD endpoints for categories, products, orders, and the authenticated user's profile
- Populated related data in product, category, user, and order responses
- Validation, duplicate-key, invalid-ID, not-found, and server error responses
- Helmet security headers, CORS, and a health endpoint

## Requirements

- Node.js 18 or later
- MongoDB (local or hosted)

## Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a `.env` file in the project root:

   ```dotenv
   PORT=8000
   MONGO_URL=mongodb://127.0.0.1:27017/data_association
   JWT_SECRET=replace-this-with-a-random-secret-at-least-32-characters
   JWT_EXPIRES_IN=1h
   ```

   Use a unique, unpredictable `JWT_SECRET` of at least 32 characters. Do not commit `.env`.

3. Make sure MongoDB is running and start the API:

   ```sh
   npm start
   ```

   The API listens on `http://localhost:3000` by default. Set `PORT` to use another port.

4. Run the tests:

   ```sh
   npm test
   ```

## Data relationships

| Model | Relationship | Details |
| --- | --- | --- |
| User | One user has many orders | `Order.userId` references `User`; the user's `orders` virtual populates matching orders. |
| Order | One order belongs to a user and contains product lines | `items[]` contains a `productId` reference, `quantity`, and `unitPrice` snapshot. |
| Product | Each product belongs to a category | `Product.categoryId` references `Category`. |
| Category | One category has many products | The category's `products` virtual populates matching products. |

Orders are private to the authenticated user. When an order is created or its items are updated, the API reads current product prices and stores them as `unitPrice`; `totalAmount` is calculated by the server. Product prices are not changed when the catalog is later updated.

Categories with products, products that occur in an order, and users with orders cannot be deleted. Resolve/remove the associated records first.

## API conventions

- Base URL: `http://localhost:8000` (or the value configured by `PORT`)
- Send JSON using `Content-Type: application/json`.
- Except for `GET /health`, registration, and login, endpoints require:

  ```http
  Authorization: Bearer <JWT>
  ```

- MongoDB document IDs are 24-character ObjectId strings.
- Successful reads and writes return JSON. Successful deletes return `204 No Content`.
- Unknown routes return `404`.

## Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Check API availability. |
| `POST` | `/api/auth/register` | No | Register a user. |
| `POST` | `/api/auth/login` | No | Authenticate and receive a JWT. |
| `GET` | `/api/users/me` | Yes | Get the current user and populated orders/product details. |
| `PATCH` | `/api/users/me` | Yes | Update the current user's profile. |
| `DELETE` | `/api/users/me` | Yes | Delete the current user if they have no orders. |
| `GET` | `/api/categories` | Yes | List categories with their products. |
| `GET` | `/api/categories/:id` | Yes | Get a category with its products. |
| `POST` | `/api/categories` | Yes | Create a category. |
| `PATCH` | `/api/categories/:id` | Yes | Update a category. |
| `DELETE` | `/api/categories/:id` | Yes | Delete a category if it has no products. |
| `GET` | `/api/products` | Yes | List products with category details. |
| `GET` | `/api/products/:id` | Yes | Get a product with category details. |
| `POST` | `/api/products` | Yes | Create a product in an existing category. |
| `PATCH` | `/api/products/:id` | Yes | Update a product. |
| `DELETE` | `/api/products/:id` | Yes | Delete a product if it is not in an order. |
| `GET` | `/api/orders` | Yes | List the current user's orders, populated with user/product/category details. |
| `GET` | `/api/orders/:id` | Yes | Get one of the current user's populated orders. |
| `POST` | `/api/orders` | Yes | Create an order for the current user. |
| `PATCH` | `/api/orders/:id` | Yes | Replace an order's items and recalculate its total. |
| `DELETE` | `/api/orders/:id` | Yes | Delete one of the current user's orders. |

## cURL examples

The following examples use Windows PowerShell and `curl.exe` (rather than PowerShell's `curl` alias). They create a user, category, product, and order, exercise every endpoint, then delete the resources in dependency order. Use an email address not already registered in your database.

Set the base URL:

```powershell
$base = "http://localhost:8000"
```

### Health check

```powershell
curl.exe -i "$base/health"
```

Expected response:

```json
{"status":"ok"}
```

### Register and log in

Registration returns a public user profile without the password or password hash.

```powershell
$body = @{
  email = "ada@example.com"
  password = "correct-horse-battery"
  firstName = "Ada"
  lastName = "Lovelace"
} | ConvertTo-Json -Compress

$registered = curl.exe -sS -X POST "$base/api/auth/register" `
  -H "Content-Type: application/json" `
  --data-raw $body | ConvertFrom-Json
$registered
```

Log in and save the token for protected endpoints:

```powershell
$body = @{
  email = "ada@example.com"
  password = "correct-horse-battery"
} | ConvertTo-Json -Compress

$login = curl.exe -sS -X POST "$base/api/auth/login" `
  -H "Content-Type: application/json" `
  --data-raw $body | ConvertFrom-Json
$token = $login.token
$auth = "Authorization: Bearer $token"
$login
```

### User endpoints

```powershell
# Get the current user and populated orders
curl.exe -i "$base/api/users/me" -H $auth

# Update the current user's profile
$body = @{ firstName = "Augusta" } | ConvertTo-Json -Compress
curl.exe -i -X PATCH "$base/api/users/me" `
  -H $auth -H "Content-Type: application/json" --data-raw $body
```

### Category endpoints

```powershell
# List categories
curl.exe -i "$base/api/categories" -H $auth

# Create a category and capture its MongoDB document ID
$body = @{ name = "Books"; description = "Printed and digital books" } | ConvertTo-Json -Compress
$categoryResponse = curl.exe -sS -X POST "$base/api/categories" `
  -H $auth -H "Content-Type: application/json" --data-raw $body | ConvertFrom-Json
$categoryId = $categoryResponse.category._id

# Get one category and its products
curl.exe -i "$base/api/categories/$categoryId" -H $auth

# Update a category
$body = @{ description = "Books and learning materials" } | ConvertTo-Json -Compress
curl.exe -i -X PATCH "$base/api/categories/$categoryId" `
  -H $auth -H "Content-Type: application/json" --data-raw $body
```

### Product endpoints

```powershell
# List products with category details
curl.exe -i "$base/api/products" -H $auth

# Create a product in the category created above
$body = @{
  name = "Introduction to Algorithms"
  description = "A computer science textbook"
  price = 45.50
  discount = 0
  rating = 4.5
  categoryId = $categoryId
} | ConvertTo-Json -Compress
$productResponse = curl.exe -sS -X POST "$base/api/products" `
  -H $auth -H "Content-Type: application/json" --data-raw $body | ConvertFrom-Json
$productId = $productResponse.product._id

# Get one product
curl.exe -i "$base/api/products/$productId" -H $auth

# Update a product
$body = @{ price = 49.99 } | ConvertTo-Json -Compress
curl.exe -i -X PATCH "$base/api/products/$productId" `
  -H $auth -H "Content-Type: application/json" --data-raw $body
```

### Order endpoints

The order request sends product IDs and quantities only. The API resolves current prices, stores them as `unitPrice`, and calculates `totalAmount`.

```powershell
# List the signed-in user's orders
curl.exe -i "$base/api/orders" -H $auth

# Create an order
$body = @{
  items = @(
    @{ productId = $productId; quantity = 2 }
  )
} | ConvertTo-Json -Compress -Depth 5
$orderResponse = curl.exe -sS -X POST "$base/api/orders" `
  -H $auth -H "Content-Type: application/json" --data-raw $body | ConvertFrom-Json
$orderId = $orderResponse.order._id
$orderResponse

# Get one populated order
curl.exe -i "$base/api/orders/$orderId" -H $auth

# Replace the order's items and recalculate its total
$body = @{
  items = @(
    @{ productId = $productId; quantity = 1 }
  )
} | ConvertTo-Json -Compress -Depth 5
curl.exe -i -X PATCH "$base/api/orders/$orderId" `
  -H $auth -H "Content-Type: application/json" --data-raw $body
```

### Delete endpoints

Delete in dependency order: orders, products, categories, then the current user. Associated resources cannot be deleted while references remain.

```powershell
# Delete one of the current user's orders
curl.exe -i -X DELETE "$base/api/orders/$orderId" -H $auth

# Delete a product that is no longer in an order
curl.exe -i -X DELETE "$base/api/products/$productId" -H $auth

# Delete a category that no longer has products
curl.exe -i -X DELETE "$base/api/categories/$categoryId" -H $auth

# Delete the current user after their orders are removed
curl.exe -i -X DELETE "$base/api/users/me" -H $auth
```

Successful deletes return `204 No Content`. Attempts to delete a category with products, a product in an order, or a user with orders return `409 Conflict`.

## Validation and error responses

Yup validates request bodies and strips unknown fields. Important input rules include:

- Registration requires a valid email, password of at least 8 characters, first name, and last name.
- Product price must be non-negative; discount is between 0 and 100; rating is between 0 and 5; category must exist.
- Each order must have at least one line item. Each product ID must be valid, quantity must be a positive integer, and a product cannot appear more than once.
- Login and all protected routes use the bearer JWT returned by login.

Common status codes:

| Status | Meaning |
| --- | --- |
| `400` | Invalid request body or malformed document ID. |
| `401` | Missing/invalid/expired token or incorrect credentials. |
| `404` | Requested record, related category/product, or route was not found. |
| `409` | Duplicate unique value or deletion blocked by associated records. |
| `500` | Unexpected server error. |

Validation errors return a message and, where available, a list of `{ "field", "message" }` details. Other errors return a JSON `message`.

## Project layout

```text
app.js
src/
  controllers/    Request handlers and business logic
  middlewares/   Authentication, Yup validation, and error handling
  models/        User, Order, Product, and Category Mongoose models
  routes/        Auth, User, Order, Product, and Category endpoints
  utils/         HTTP errors, sequence generation, and system clock
  validators/    Yup request schemas
tests/           Model relationship, validation, and health endpoint tests
```
