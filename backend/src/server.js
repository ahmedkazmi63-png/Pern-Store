import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "./db.js";
import { requireAuth } from "./middleware/auth.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Database health check failed:", error.message);
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password required" });
  }
  const hash = await bcrypt.hash(password, 10);
  try {
    const { rows } = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name.trim(), email.trim().toLowerCase(), hash]
    );
    const token = jwt.sign({ userId: rows[0].id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user: rows[0] });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "Email already exists" });
    res.status(500).json({ error: "Server error" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await pool.query(
    "SELECT id, name, email, password_hash FROM users WHERE email = $1",
    [String(email || "").trim().toLowerCase()]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password || "", user.password_hash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});


app.get("/api/categories", async (_req, res) => {
  const { rows } = await pool.query("SELECT id, name FROM categories ORDER BY name");
  res.json(rows);
});


app.get("/api/products", async (req, res) => {
  const q = String(req.query.q || "").trim();
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  const sortBy = ["name", "price", "id"].includes(req.query.sortBy) ? req.query.sortBy : "id";
  const order = req.query.order === "desc" ? "DESC" : "ASC";
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    conditions.push(`p.name ILIKE $${params.length}`);
  }
  if (categoryId) {
    params.push(categoryId);
    conditions.push(`p.category_id = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS total FROM products p ${where}`,
    params
  );

  const listParams = [...params, limit, offset];
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.price, p.stock, p.category_id, c.name AS category_name
     FROM products p
     JOIN categories c ON c.id = p.category_id
     ${where}
     ORDER BY p.${sortBy} ${order}
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    listParams
  );

  res.json({
    items: rows,
    total: countRes.rows[0].total,
    page,
    limit,
  });
});


app.get("/api/cart", requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1
     ORDER BY ci.id`,
    [req.userId]
  );
  res.json(rows);
});

app.post("/api/cart", requireAuth, async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qty = Number(quantity);
  if (!productId || qty <= 0) return res.status(400).json({ error: "Invalid product or quantity" });

  await pool.query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, product_id)
     DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
    [req.userId, productId, qty]
  );

  const { rows } = await pool.query(
    `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price
     FROM cart_items ci JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1 ORDER BY ci.id`,
    [req.userId]
  );
  res.status(201).json(rows);
});

app.patch("/api/cart/:productId", requireAuth, async (req, res) => {
  const productId = Number(req.params.productId);
  const quantity = Number(req.body.quantity);
  if (quantity <= 0) {
    await pool.query("DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2", [req.userId, productId]);
  } else {
    await pool.query(
      "UPDATE cart_items SET quantity = $3 WHERE user_id = $1 AND product_id = $2",
      [req.userId, productId, quantity]
    );
  }
  const { rows } = await pool.query(
    `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price
     FROM cart_items ci JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1 ORDER BY ci.id`,
    [req.userId]
  );
  res.json(rows);
});

app.delete("/api/cart/:productId", requireAuth, async (req, res) => {
  await pool.query("DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2", [
    req.userId,
    Number(req.params.productId),
  ]);
  res.status(204).send();
});


app.get("/api/orders", requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, total_amount, payment_status, created_at FROM orders WHERE user_id = $1 ORDER BY id DESC",
    [req.userId]
  );
  res.json(rows);
});

app.post("/api/orders", requireAuth, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const cartRes = await client.query(
      `SELECT ci.product_id, ci.quantity, p.price
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1`,
      [req.userId]
    );
    if (cartRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Cart is empty" });
    }

    const total = cartRes.rows.reduce((sum, r) => sum + Number(r.price) * r.quantity, 0);
    const orderRes = await client.query(
      "INSERT INTO orders (user_id, total_amount, payment_status) VALUES ($1, $2, 'PAID_MOCK') RETURNING id, total_amount, payment_status, created_at",
      [req.userId, total]
    );
    const order = orderRes.rows[0];

    for (const item of cartRes.rows) {
      await client.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1, $2, $3, $4)",
        [order.id, item.product_id, item.quantity, item.price]
      );
    }

    await client.query("DELETE FROM cart_items WHERE user_id = $1", [req.userId]);
    await client.query("COMMIT");
    res.status(201).json(order);
  } catch {
    await client.query("ROLLBACK");
    res.status(500).json({ error: "Checkout failed" });
  } finally {
    client.release();
  }
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));