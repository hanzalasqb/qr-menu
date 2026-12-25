-- Every business table carries hotel_id, so one database can serve many hotels.
-- Prices are integers in minor units (paisa); times are Unix milliseconds.

CREATE TABLE IF NOT EXISTS hotels (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL,
  tagline       TEXT NOT NULL DEFAULT '',
  logo          TEXT,
  theme_color   TEXT NOT NULL DEFAULT '#0b6b4f',
  currency      TEXT NOT NULL DEFAULT 'Rs.',
  accepting     INTEGER NOT NULL DEFAULT 1,
  public_url    TEXT,
  next_order_no INTEGER NOT NULL DEFAULT 1001,
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY,
  hotel_id      INTEGER NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('owner','kitchen')),
  password_hash TEXT NOT NULL,
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tables (
  id         INTEGER PRIMARY KEY,
  hotel_id   INTEGER NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  label      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (hotel_id, label)
);

-- The QR holds only this random token, never the table number.
CREATE TABLE IF NOT EXISTS qr_codes (
  table_id   INTEGER PRIMARY KEY REFERENCES tables(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id       INTEGER PRIMARY KEY,
  hotel_id INTEGER NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  name     TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_categories_hotel ON categories(hotel_id, position);

CREATE TABLE IF NOT EXISTS menu_items (
  id          INTEGER PRIMARY KEY,
  hotel_id    INTEGER NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price       INTEGER NOT NULL CHECK (price >= 0),
  image       TEXT,
  available   INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_items_hotel ON menu_items(hotel_id, category_id);

CREATE TABLE IF NOT EXISTS orders (
  id           INTEGER PRIMARY KEY,
  hotel_id     INTEGER NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  table_id     INTEGER REFERENCES tables(id) ON DELETE SET NULL,
  table_label  TEXT NOT NULL,
  order_no     INTEGER NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','preparing','ready','completed','cancelled')),
  total        INTEGER NOT NULL,
  note         TEXT NOT NULL DEFAULT '',
  public_token TEXT NOT NULL UNIQUE,
  client_key   TEXT NOT NULL UNIQUE,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL,
  UNIQUE (hotel_id, order_no)
);
CREATE INDEX IF NOT EXISTS idx_orders_hotel_time ON orders(hotel_id, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_hotel_status ON orders(hotel_id, status);

-- Name and price are copied, so later menu edits never change an old bill.
CREATE TABLE IF NOT EXISTS order_items (
  id           INTEGER PRIMARY KEY,
  order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  price        INTEGER NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity > 0)
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_status (
  id       INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status   TEXT NOT NULL,
  user_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  at       INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_order_status_order ON order_status(order_id);