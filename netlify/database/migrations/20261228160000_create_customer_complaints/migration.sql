CREATE TABLE "customer_complaints" (
  "id" text PRIMARY KEY,
  "reference" text NOT NULL UNIQUE,
  "customer_name" text NOT NULL,
  "email" text NOT NULL,
  "phone" text NOT NULL,
  "order_reference" text DEFAULT '' NOT NULL,
  "subject" text NOT NULL,
  "message" text NOT NULL,
  "status" text DEFAULT 'open' NOT NULL,
  "created_at" text NOT NULL
);
