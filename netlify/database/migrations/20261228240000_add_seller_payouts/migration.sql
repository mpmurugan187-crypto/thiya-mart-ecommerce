ALTER TABLE "seller_commission_entries" ADD COLUMN "payout_id" text;

CREATE TABLE "seller_payouts" (
  "id" text PRIMARY KEY NOT NULL,
  "seller_id" text NOT NULL REFERENCES "seller_applications"("id"),
  "amount" integer NOT NULL,
  "status" text DEFAULT 'requested' NOT NULL,
  "payment_reference" text,
  "requested_at" text NOT NULL,
  "paid_at" text
);
