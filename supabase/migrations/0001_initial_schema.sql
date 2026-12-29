-- THIYA MART Supabase PostgreSQL schema.
-- Apply to a NEW/empty Supabase project only. This does not copy legacy Netlify data.
-- Keep all marketplace writes behind trusted TanStack Start server functions.
-- RLS is enabled on every table; do not add permissive anon/authenticated policies.

create table if not exists public.seller_applications (
  id text primary key,
  reference text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  business_name text not null,
  business_type text not null,
  address text not null,
  terms_accepted_at text,
  terms_version text,
  status text not null default 'pending',
  created_at text not null
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  unit text not null,
  price integer not null,
  image text not null,
  featured boolean not null default false,
  position integer not null default 100,
  seller_id text references public.seller_applications(id)
);

create table if not exists public.store_settings (
  id text primary key,
  whatsapp_phone text not null
);

create table if not exists public.customer_complaints (
  id text primary key,
  reference text not null unique,
  customer_name text not null,
  email text not null,
  phone text not null,
  order_reference text not null default '',
  subject text not null,
  message text not null,
  status text not null default 'open',
  created_at text not null
);

create table if not exists public.orders (
  id text primary key,
  reference text not null unique,
  customer_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  pincode text not null,
  customer_id text,
  razorpay_order_id text,
  razorpay_payment_id text,
  shipping_carrier text,
  tracking_number text,
  tracking_url text,
  items text not null,
  subtotal integer not null,
  payment_method text not null default 'cash_on_delivery',
  payment_status text not null default 'pending',
  status text not null default 'placed',
  created_at text not null
);

create table if not exists public.seller_order_statuses (
  id text primary key,
  order_id text not null references public.orders(id),
  seller_id text not null references public.seller_applications(id),
  status text not null default 'confirmed',
  updated_at text not null
);

create unique index if not exists seller_order_statuses_order_seller_idx
  on public.seller_order_statuses(order_id, seller_id);

create table if not exists public.seller_commission_entries (
  id text primary key,
  order_id text not null references public.orders(id),
  seller_id text not null references public.seller_applications(id),
  gross_amount integer not null,
  commission_amount integer not null,
  commission_tax_amount integer not null default 0,
  platform_borne_commission_tax_amount integer not null default 0,
  seller_amount integer not null,
  status text not null default 'earned',
  payout_id text,
  created_at text not null
);

create unique index if not exists seller_commission_entries_order_seller_idx
  on public.seller_commission_entries(order_id, seller_id);

create table if not exists public.seller_payouts (
  id text primary key,
  seller_id text not null references public.seller_applications(id),
  amount integer not null,
  status text not null default 'requested',
  payment_reference text,
  requested_at text not null,
  paid_at text
);

alter table public.seller_applications enable row level security;
alter table public.products enable row level security;
alter table public.store_settings enable row level security;
alter table public.customer_complaints enable row level security;
alter table public.orders enable row level security;
alter table public.seller_order_statuses enable row level security;
alter table public.seller_commission_entries enable row level security;
alter table public.seller_payouts enable row level security;
