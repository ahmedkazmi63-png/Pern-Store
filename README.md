# Product.mania — PERN Store

Product.mania is my Web Engineering course assignment: a full-stack online
retail store built with the PERN stack (PostgreSQL, Express.js, React, and
Node.js). Customers can browse and filter a product catalog, register or log
in, maintain a server-synchronized cart, and place orders using a clearly
labelled mock checkout.

This repository contains the complete application source, PostgreSQL schema
and sample catalog, setup instructions, and [Pern_Store.pdf](./Pern_Store.pdf),
an explanatory presentation of the application and its workflows.

## Course assignment context

The project implements the online retail scenario assigned in the Web
Engineering course. Its required areas are routing, Redux state management,
product search/filtering/table features, PostgreSQL-backed product and cart
APIs, authenticated cart management, and mock checkout with order
confirmation.

The PDF is a visual explanation aid for presenting what the application does.
It contains an overview and screenshots; the complete, editable source code
and database schema are provided in this repository rather than repeated in
the PDF.

## Features

### Storefront and routing

- `/` — store home page.
- `/about` — About page loaded with React lazy loading.
- `/products` — product catalog with API-backed and static demonstration data.
- `/login` — login and account registration form.
- `/dashboard`, `/cart`, and `/orders` — customer pages protected by
  `PrivateRoute`; unauthenticated visitors are sent to login.
- The navigation bar shows the current user, cart item count, and links to the
  main pages.

### Product catalog

- The API-backed catalog reads products and categories from PostgreSQL.
- Search matches product names; category filtering uses the category ID.
- Clicking the Product or Price table headings sorts the API results.
- Server-side pagination uses the `page` and `limit` query parameters.
- The **Show Static Table** button switches to a small in-memory sample table;
  switch back to use the database API.

### State and cart

- Redux Toolkit is configured in `frontend/src/store/store.js`.
- `counterSlice` manages the product quantity selector.
- `storeSlice` holds the customer, authentication token, product catalog,
  categories, cart, and order state.
- `createAsyncThunk` actions perform asynchronous API calls.
- Authenticated add, quantity update, removal, and checkout requests are
  persisted by the backend. The UI total is calculated from cart item prices
  and quantities.

### Authentication and orders

- Registration hashes passwords with bcrypt before storing them.
- Login issues a JSON Web Token (JWT); the frontend stores the token and sends
  it as a Bearer token on protected API requests.
- The server checks the token independently of the frontend route guard.
- Checkout creates an order and order-item snapshots in a database
  transaction, marks it `PAID_MOCK`, and clears the customer's cart.
- This is a mock payment demonstration only. It does not charge a card or
  contact a payment provider; the card-last-four field is not sent to or stored
  by the backend.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Redux Toolkit, React Redux |
| Product table | TanStack React Table v8 |
| Backend | Node.js, Express.js, `pg` PostgreSQL client |
| Authentication | bcryptjs, JSON Web Tokens |
| Development | npm, Nodemon, Concurrently, Oxlint |
| Database | PostgreSQL |

## Project layout

```text
Pern-Store/
├── backend/
│   ├── .env.example          # Safe template; copy to .env and edit locally
│   ├── schema.sql            # Tables, relationships, and sample catalog
│   ├── src/
│   │   ├── db.js             # PostgreSQL connection pool
│   │   ├── server.js         # REST API and checkout transaction
│   │   └── middleware/
│   │       └── auth.js       # JWT authentication middleware
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/       # Navbar and protected-route wrapper
│   │   ├── pages/            # Home, About, Products, Login, Cart, etc.
│   │   ├── store/            # Redux store, store slice, counter slice
│   │   ├── App.jsx           # Client-side routes
│   │   └── main.jsx          # React, Redux, and router entry point
│   ├── vite.config.js        # Vite development server and /api proxy
│   └── package.json
├── package.json              # Starts both development servers
├── README.md
└── Pern_Store.pdf             # Explanatory overview and app screenshots
```

`backend/.env` is intentionally excluded from Git. Never commit database
passwords, JWT secrets, real customer credentials, or other local secrets.

## Database design

Apply [`backend/schema.sql`](./backend/schema.sql) to create the tables and
insert the sample catalog. The relationships are:

```text
categories 1 ─── * products
users      1 ─── * cart_items * ─── 1 products
users      1 ─── * orders
orders     1 ─── * order_items * ─── 1 products
```

- `users`: name, unique email, bcrypt password hash, and creation time.
- `categories`: unique category names.
- `products`: category, name, price, stock, and creation time.
- `cart_items`: user/product pair, quantity greater than zero, and a unique
  constraint so a user's cart has at most one row per product.
- `orders`: customer, total, mock payment status, and creation time.
- `order_items`: product, quantity, and unit price captured when the order is
  placed.

Deleting a user cascades to their cart and orders; deleting an order cascades
to its order items. Products reference categories, and order items reference
products.

## Requirements

- Node.js and npm. Vite 8 requires Node.js 20.19+ or 22.12+.
- PostgreSQL running locally or reachable through a connection string.
- `psql` available on `PATH` to apply the schema.

Check the installed versions:

```powershell
node --version
npm --version
psql --version
```

## Setup on Windows

Run these commands from the repository root in PowerShell.

### 1. Create the database and tables

Create a PostgreSQL database named `store_db` if it does not already exist:

```powershell
createdb store_db
```

If `createdb` is unavailable, create the database in `psql` or pgAdmin. Then
apply the schema and sample categories/products:

```powershell
psql -d store_db -f backend/schema.sql
```

The schema uses `CREATE TABLE IF NOT EXISTS` and the sample catalog is safe to
re-apply for the existing categories/products.

### 2. Configure the backend

Copy the safe environment template:

```powershell
Copy-Item backend\.env.example backend\.env
```

Edit `backend\.env` and set values for your PostgreSQL user/password and a
private random JWT secret:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/store_db
JWT_SECRET=replace-this-with-a-long-random-secret
```

Do not use the example secret in a deployed application.

### 3. Install dependencies

Install the root runner and the dependencies in both applications:

```powershell
npm install
npm install --prefix backend
npm install --prefix frontend
```

### 4. Start the frontend and backend

Start both servers together from the repository root:

```powershell
npm run dev
```

The root script runs the Express API with Nodemon and Vite together. Keep this
terminal open while using the app.

| Service | Address |
| --- | --- |
| React frontend | <http://localhost:5173> |
| Express API health check | <http://localhost:5000/api/health> |
| Products API | <http://localhost:5000/api/products> |

The Vite development server proxies frontend `/api` requests to
`http://localhost:5000`. Vite forces dependency re-optimization at startup to
avoid stale pre-bundled frontend dependencies.

## Using the application

1. Open <http://localhost:5173> and choose **Products**.
2. Search by product name, choose a category, sort by Product or Price, and
   page through API results. Use **Show Static Table** to view the sample table.
3. Choose **Login** and create an account, or log in with an existing account.
4. Add products to the cart. Change quantities or remove items on the Cart page.
5. Review the total and use **Pay & Place Order (Mock)** to create a test order.
6. View order confirmation/history on **Orders** and account totals on
   **Dashboard**.

You can register an account from the Login page using an email address not
already present in the database.

## API reference

All routes are prefixed with `/api`. Routes marked **Bearer token** require
`Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Checks that the API can query PostgreSQL. |
| `POST` | `/auth/register` | No | Creates an account and returns a JWT and user. |
| `POST` | `/auth/login` | No | Verifies credentials and returns a JWT and user. |
| `GET` | `/categories` | No | Lists categories. |
| `GET` | `/products` | No | Lists/searches/filters/sorts/paginates products. |
| `GET` | `/cart` | Bearer token | Loads the signed-in user's cart. |
| `POST` | `/cart` | Bearer token | Adds a product or increments its quantity. |
| `PATCH` | `/cart/:productId` | Bearer token | Sets a quantity; zero or less removes the item. |
| `DELETE` | `/cart/:productId` | Bearer token | Removes a product from the cart. |
| `GET` | `/orders` | Bearer token | Lists the user's orders. |
| `POST` | `/orders` | Bearer token | Checks out the cart using mock payment. |

Product list query parameters:

| Parameter | Meaning | Example |
| --- | --- | --- |
| `q` | Case-insensitive product-name search | `?q=ipad` |
| `categoryId` | Filter by category ID | `?categoryId=1` |
| `sortBy` | `id`, `name`, or `price` | `?sortBy=price` |
| `order` | `asc` or `desc` | `?order=desc` |
| `page` | One-based page number | `?page=2` |
| `limit` | Page size, capped at 50 | `?limit=5` |

Example:

```text
GET http://localhost:5000/api/products?q=phone&categoryId=1&sortBy=price&order=asc&page=1&limit=5
```

## Project scripts and validation

| Command | Description |
| --- | --- |
| `npm run dev` | Starts backend and frontend together from the root. |
| `npm run dev --prefix backend` | Starts only the backend API. |
| `npm run dev --prefix frontend` | Starts only Vite. |
| `npm run build --prefix frontend` | Builds the frontend for production. |
| `npm run lint --prefix frontend` | Runs Oxlint on frontend source. |
| `npm run preview --prefix frontend` | Serves the built frontend locally. |

The frontend production build was verified. Oxlint may report a React Compiler
compatibility warning for TanStack Table; this does not prevent the build.

## Troubleshooting

- **Blank page or missing TanStack exports:** stop old Vite processes and run
  `npm run dev` again. The frontend dev script uses `vite --force` to rebuild
  Vite's dependency cache.
- **Database health reports disconnected:** confirm PostgreSQL is running,
  `backend/.env` has the correct `DATABASE_URL`, and `/api/health` is reachable.
- **Relation/table does not exist:** create `store_db` and apply
  `psql -d store_db -f backend/schema.sql`.
- **Port already in use:** close the other process using port 5000 or 5173,
  then restart the root `npm run dev` command.
- **Protected pages redirect to Login:** sign in again; the frontend token is
  stored in browser local storage and must remain valid.

## Scope and security notes

- This repository is a local educational demo, not a production-ready
  commerce deployment.
- Payment is mocked. Never enter real card data.
- Keep `backend/.env` private and use a strong unique `JWT_SECRET`.
- The app has no product administration or real payment-provider integration.
- For deployment, configure restrictive CORS, HTTPS, environment secret
  management, input validation/rate limits, and production database backups.
