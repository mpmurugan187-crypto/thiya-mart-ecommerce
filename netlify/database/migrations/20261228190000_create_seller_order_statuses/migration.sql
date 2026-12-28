CREATE TABLE "seller_order_statuses" (
  "id" text PRIMARY KEY,
  "order_id" text NOT NULL REFERENCES "orders"("id"),
  "seller_id" text NOT NULL REFERENCES "seller_applications"("id"),
  "status" text DEFAULT 'confirmed' NOT NULL,
  "updated_at" text NOT NULL
);
CREATE UNIQUE INDEX "seller_order_statuses_order_seller_idx"
  ON "seller_order_statuses" ("order_id", "seller_id");
