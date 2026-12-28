CREATE TABLE "orders" (
  "id" text PRIMARY KEY,
  "reference" text NOT NULL UNIQUE,
  "customer_name" text NOT NULL,
  "phone" text NOT NULL,
  "address" text NOT NULL,
  "city" text NOT NULL,
  "pincode" text NOT NULL,
  "items" text NOT NULL,
  "subtotal" integer NOT NULL,
  "payment_method" text DEFAULT 'cash_on_delivery' NOT NULL,
  "payment_status" text DEFAULT 'pending' NOT NULL,
  "status" text DEFAULT 'placed' NOT NULL,
  "created_at" text NOT NULL
);
