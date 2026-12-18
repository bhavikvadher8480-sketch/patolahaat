CREATE TABLE IF NOT EXISTS sellers (
  id TEXT PRIMARY KEY,
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending'
);

ALTER TABLE sellers ALTER COLUMN status SET DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  profile JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'seller', 'customer')),
  seller_id TEXT REFERENCES sellers(id),
  customer_id TEXT REFERENCES customers(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((role = 'seller' AND seller_id IS NOT NULL) OR role != 'seller'),
  CHECK ((role = 'customer' AND customer_id IS NOT NULL) OR role != 'customer')
);

CREATE TABLE IF NOT EXISTS seller_status_audit (
  id BIGSERIAL PRIMARY KEY,
  seller_id TEXT NOT NULL REFERENCES sellers(id),
  actor_user_id TEXT NOT NULL REFERENCES users(id),
  old_status TEXT NOT NULL,
  new_status TEXT NOT NULL CHECK (new_status IN ('approved', 'rejected', 'suspended')),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  seller_id TEXT NOT NULL REFERENCES sellers(id),
  name TEXT NOT NULL,
  image TEXT NOT NULL DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('percent', 'flat')),
  value NUMERIC(12, 2) NOT NULL CHECK (value >= 0),
  min_order NUMERIC(12, 2) NOT NULL DEFAULT 0,
  max_discount NUMERIC(12, 2),
  active BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at DATE
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  seller_id TEXT NOT NULL REFERENCES sellers(id),
  customer_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN (
    'New', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'In Transit',
    'Out for Delivery', 'Delivered', 'Cancelled', 'Return Requested',
    'Returned', 'Refunded', 'Delivery Failed'
  )),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  discount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  shipping NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  commission_rate NUMERIC(5, 2) NOT NULL DEFAULT 5,
  commission_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  seller_net NUMERIC(12, 2) NOT NULL DEFAULT 0,
  coupon_code TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT 'Online',
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  shipping_address JSONB NOT NULL,
  courier_company TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  shipment_date DATE,
  estimated_delivery_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  delivery_confirmation_source TEXT CHECK (delivery_confirmation_source IN ('courier', 'admin_override')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  tracking_source TEXT
);

ALTER TABLE orders ALTER COLUMN payment_method SET DEFAULT 'Online';
ALTER TABLE orders ALTER COLUMN payment_status SET DEFAULT 'Pending';

UPDATE orders
SET payment_method='Legacy demo (no payment)', payment_status='Not paid - legacy demo'
WHERE payment_method ILIKE '%simulated%'
   OR payment_method ILIKE '%cash on delivery%'
   OR payment_status ILIKE '%simulated%'
   OR payment_status ILIKE '%demo%';

CREATE INDEX IF NOT EXISTS orders_customer_created_idx ON orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_seller_created_idx ON orders(seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_idx ON orders(status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS orders_tracking_awb_unique_idx
  ON orders(courier_company, tracking_number)
  WHERE tracking_number IS NOT NULL;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  image TEXT NOT NULL DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  seller_id TEXT NOT NULL REFERENCES sellers(id)
);

CREATE TABLE IF NOT EXISTS tracking_events (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  location TEXT,
  occurred_at TIMESTAMPTZ,
  source TEXT NOT NULL CHECK (source IN ('manual', 'shiprocket', 'admin')),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  provider_event_id TEXT UNIQUE,
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tracking_events_verified_source_check CHECK (NOT verified OR source='shiprocket')
);

ALTER TABLE tracking_events ALTER COLUMN occurred_at DROP NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname='tracking_events_verified_source_check' AND conrelid='tracking_events'::regclass
  ) THEN
    ALTER TABLE tracking_events ADD CONSTRAINT tracking_events_verified_source_check
      CHECK (NOT verified OR source='shiprocket');
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS tracking_events_order_time_idx ON tracking_events(order_id, occurred_at);

CREATE TABLE IF NOT EXISTS webhook_events (
  provider TEXT NOT NULL,
  event_key TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  payload JSONB NOT NULL,
  processing_error TEXT,
  PRIMARY KEY (provider, event_key)
);

CREATE TABLE IF NOT EXISTS order_audit (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  actor_user_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  old_status TEXT,
  new_status TEXT,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_notifications (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  recipient_user_id TEXT NOT NULL REFERENCES users(id),
  event_key TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  UNIQUE (order_id, recipient_user_id, event_key)
);

CREATE TABLE IF NOT EXISTS order_cases (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  opened_by_user_id TEXT NOT NULL REFERENCES users(id),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolution_note TEXT,
  resolved_by_user_id TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_confirmation_source TEXT
  CHECK (delivery_confirmation_source IN ('courier', 'admin_override'));

UPDATE orders o
SET delivery_confirmation_source = CASE
  WHEN EXISTS (
    SELECT 1 FROM tracking_events e
    WHERE e.order_id=o.id AND e.status='Delivered' AND e.source='shiprocket' AND e.verified=TRUE
  ) THEN 'courier'
  WHEN EXISTS (
    SELECT 1 FROM tracking_events e
    WHERE e.order_id=o.id AND e.status='Delivered' AND e.source='admin'
  ) THEN 'admin_override'
  ELSE delivery_confirmation_source
END
WHERE o.status='Delivered' AND o.delivery_confirmation_source IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname='orders_delivered_confirmation_check' AND conrelid='orders'::regclass
  ) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_delivered_confirmation_check
      CHECK (status <> 'Delivered' OR delivery_confirmation_source IS NOT NULL);
  END IF;
END;
$$;
