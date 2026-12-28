CREATE TABLE "seller_commission_entries" (
  "id" text PRIMARY KEY NOT NULL,
  "order_id" text NOT NULL REFERENCES "orders"("id"),
  "seller_id" text NOT NULL REFERENCES "seller_applications"("id"),
  "gross_amount" integer NOT NULL,
  "commission_amount" integer NOT NULL,
  "seller_amount" integer NOT NULL,
  "status" text DEFAULT 'earned' NOT NULL,
  "created_at" text NOT NULL
);

CREATE UNIQUE INDEX "seller_commission_entries_order_seller_idx"
  ON "seller_commission_entries" ("order_id", "seller_id");
