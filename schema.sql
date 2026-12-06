-- Zestique Restaurant: database schema (PostgreSQL / Neon)
-- Run this whole file once in the Neon SQL Editor on an empty database.

-- ========== Better Auth tables ==========

CREATE TABLE IF NOT EXISTS public."user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL,
  image text,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  role text
);

CREATE TABLE IF NOT EXISTS public.session (
  id text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  token text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz NOT NULL,
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.account (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS public.verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ========== Menu ==========

CREATE TABLE IF NOT EXISTS public.menu_items (
  id bigserial PRIMARY KEY,
  name varchar NOT NULL,
  description text NOT NULL,
  detail varchar,
  price numeric NOT NULL,
  category varchar DEFAULT 'Zestique Special',
  is_available boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  image_url text
);

-- ========== Orders ==========

CREATE TABLE IF NOT EXISTS public.orders (
  id bigserial PRIMARY KEY,
  user_id text NOT NULL,
  total numeric NOT NULL,
  status varchar NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  customer_name text,
  customer_email text,
  phone text,
  delivery_address text,
  discount_percent integer NOT NULL DEFAULT 0,
  discount_amount numeric NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS orders_user_id_idx ON public.orders (user_id);

CREATE TABLE IF NOT EXISTS public.order_items (
  id bigserial PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id bigint,
  item_name varchar NOT NULL,
  quantity integer NOT NULL,
  unit_price numeric NOT NULL
);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON public.order_items (order_id);

-- ========== Staff management ==========

CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id text NOT NULL UNIQUE REFERENCES public."user"(id) ON DELETE CASCADE,
  staff_code varchar NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  require_password_change boolean NOT NULL DEFAULT false,
  last_login_at timestamptz,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_activity_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_user_id text,
  target_user_id text,
  action varchar NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_login_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id text,
  email text NOT NULL,
  event_type varchar NOT NULL,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_completion_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id bigint NOT NULL,
  waiter_user_id text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now()
);

-- ========== Customer suggestions ==========

CREATE TABLE IF NOT EXISTS public.suggestions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id text,
  name text,
  email text,
  category varchar NOT NULL,
  message text NOT NULL,
  status varchar NOT NULL DEFAULT 'New',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ========== Legacy table (old login system, optional) ==========

CREATE TABLE IF NOT EXISTS public.admin_credentials (
  username text PRIMARY KEY,
  password_hash text NOT NULL,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);