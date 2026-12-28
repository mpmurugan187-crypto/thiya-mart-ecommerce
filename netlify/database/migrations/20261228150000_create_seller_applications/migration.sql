CREATE TABLE "seller_applications" (
  "id" text PRIMARY KEY,
  "reference" text NOT NULL UNIQUE,
  "full_name" text NOT NULL,
  "email" text NOT NULL,
  "phone" text NOT NULL,
  "business_name" text NOT NULL,
  "business_type" text NOT NULL,
  "address" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "created_at" text NOT NULL
);
