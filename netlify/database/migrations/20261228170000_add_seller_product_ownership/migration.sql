ALTER TABLE "products" ADD COLUMN "seller_id" text REFERENCES "seller_applications"("id");
CREATE INDEX "products_seller_id_idx" ON "products" ("seller_id");
