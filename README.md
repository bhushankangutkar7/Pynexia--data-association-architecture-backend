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

2. Create a `.env` file in the project root. Start from `.env.example`:

   ```dotenv
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/data_association
   JWT_SECRET=replace-this-with-a-random-secret-at-least-32-characters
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

- Base URL: `http://localhost:3000`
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

The examples use a POSIX shell and `jq` to capture IDs and the JWT from responses. Replace IDs or adapt variable syntax if using PowerShell or Windows Command Prompt.

Set the base URL:

```sh
BASE_URL=http://localhost:3000
```

### Health check

```sh
curl -i "$BASE_URL/health"
```

Expected response:

```json
{"status":"ok"}
```

### Register and log in

```sh
curl -i -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ada@example.com",
    "password": "correct-horse-battery",
    "firstName": "Ada",
    "lastName": "Lovelace"
  }'
```

Registration returns the public user profile (never the password or password hash). Log in to receive a token:

```sh
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ada@example.com",
    "password": "correct-horse-battery"
  }')

echo "$LOGIN_RESPONSE"
TOKEN=$(printf '%s' "$LOGIN_RESPONSE" | jq -r '.token')
```

Use the token for the authenticated requests below:

```sh
AUTH_HEADER="Authorization: Bearer $TOKEN"
```

### Create a category and product

```sh
CATEGORY_RESPONSE=$(curl -s -X POST "$BASE_URL/api/categories" \
  -H "$AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Books",
    "description": "Printed and digital books"
  }')

echo "$CATEGORY_RESPONSE"
CATEGORY_ID=$(printf '%s' "$CATEGORY_RESPONSE" | jq -r '.category._id')
```

Create a product with that category ID:

```sh
PRODUCT_RESPONSE=$(curl -s -X POST "$BASE_URL/api/products" \
  -H "$AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"Introduction to Algorithms\",
    \"description\": \"A computer science textbook\",
    \"price\": 45.50,
    \"discount\": 0,
    \"rating\": 4.5,
    \"categoryId\": \"$CATEGORY_ID\"
  }")

echo "$PRODUCT_RESPONSE"
PRODUCT_ID=$(printf '%s' "$PRODUCT_RESPONSE" | jq -r '.product._id')
```

### Create and retrieve an order

The request supplies product IDs and quantities only. The API resolves the product prices and calculates the total.

```sh
ORDER_RESPONSE=$(curl -s -X POST "$BASE_URL/api/orders" \
  -H "$AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d "{
    \"items\": [
      { \"productId\": \"$PRODUCT_ID\", \"quantity\": 2 }
    ]
  }")

echo "$ORDER_RESPONSE"
ORDER_ID=$(printf '%s' "$ORDER_RESPONSE" | jq -r '.order._id')
```

List the signed-in user's orders:

```sh
curl -i "$BASE_URL/api/orders" \
  -H "$AUTH_HEADER"
```

Get one order:

```sh
curl -i "$BASE_URL/api/orders/$ORDER_ID" \
  -H "$AUTH_HEADER"
```

The populated response includes the order's user, its product details, and each product's category.

### Read related catalog data

```sh
# List products with category details
curl -i "$BASE_URL/api/products" \
  -H "$AUTH_HEADER"

# Get one category with its products
curl -i "$BASE_URL/api/categories/$CATEGORY_ID" \
  -H "$AUTH_HEADER"

# Get the current user and their populated orders
curl -i "$BASE_URL/api/users/me" \
  -H "$AUTH_HEADER"
```

### Update resources

PATCH bodies contain only fields to change. User, product, and category updates require at least one valid field. Updating order items replaces the full item list and recalculates its total.

```sh
# Update profile
curl -i -X PATCH "$BASE_URL/api/users/me" \
  -H "$AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Augusta"}'

# Update product price
curl -i -X PATCH "$BASE_URL/api/products/$PRODUCT_ID" \
  -H "$AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{"price":49.99}'

# Update category description
curl -i -X PATCH "$BASE_URL/api/categories/$CATEGORY_ID" \
  -H "$AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{"description":"Books and learning materials"}'

# Replace order items
curl -i -X PATCH "$BASE_URL/api/orders/$ORDER_ID" \
  -H "$AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d "{\"items\":[{\"productId\":\"$PRODUCT_ID\",\"quantity\":1}]}"
```

### Delete resources

```sh
curl -i -X DELETE "$BASE_URL/api/orders/$ORDER_ID" \
  -H "$AUTH_HEADER"

curl -i -X DELETE "$BASE_URL/api/products/$PRODUCT_ID" \
  -H "$AUTH_HEADER"

curl -i -X DELETE "$BASE_URL/api/categories/$CATEGORY_ID" \
  -H "$AUTH_HEADER"

curl -i -X DELETE "$BASE_URL/api/users/me" \
  -H "$AUTH_HEADER"
```

Delete related records in order: orders, then products, then categories, and finally the user. Each delete returns `204 No Content` if successful; protected associated records return `409 Conflict`.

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

Validation errors return a message and, where available, a list of `{ "path", "message" }` details. Other errors return a JSON `message`.

## Project layout

```text
app.js
src/
  controllers/    Request handlers and business logic
  middlewares/   Authentication, Yup validation, and error handling
  models/        User, Order, Product, and Category Mongoose models
  routes/        Auth, User, Order, Product, and Category endpoints
  utils/         Shared HTTP error type
  validators/    Yup request schemas
tests/           Model relationship, validation, and health endpoint tests
```
