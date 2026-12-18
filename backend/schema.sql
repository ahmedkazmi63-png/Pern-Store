CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  name VARCHAR(160) NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_amount NUMERIC(10, 2) NOT NULL,
  payment_status VARCHAR(40) NOT NULL DEFAULT 'PAID_MOCK',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL
);

INSERT INTO categories (name)
VALUES ('Electronics'), ('Footwear'), ('Accessories')
ON CONFLICT (name) DO NOTHING;

INSERT INTO products (name, category_id, price, stock)
SELECT seed.name, categories.id, seed.price, seed.stock
FROM (VALUES
  ('iPad', 'Electronics', 4500.00, 12),
  ('MacBook Pro', 'Electronics', 7900.00, 8),
  ('Samsung Galaxy S21', 'Electronics', 3000.00, 15),
  ('Adidas Shoes', 'Footwear', 9000.00, 20),
  ('Meta Glasses', 'Accessories', 10000.00, 5)
) AS seed(name, category_name, price, stock)
JOIN categories ON categories.name = seed.category_name
WHERE NOT EXISTS (
  SELECT 1
  FROM products
  WHERE products.name = seed.name
    AND products.category_id = categories.id
);
