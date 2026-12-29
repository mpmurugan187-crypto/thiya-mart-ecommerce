import { boolean, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'

export const sellerApplications = pgTable('seller_applications', {
  id: text().primaryKey(),
  reference: text().notNull().unique(),
  fullName: text('full_name').notNull(),
  email: text().notNull(),
  phone: text().notNull(),
  businessName: text('business_name').notNull(),
  businessType: text('business_type').notNull(),
  address: text().notNull(),
  termsAcceptedAt: text('terms_accepted_at'),
  termsVersion: text('terms_version'),
  status: text().notNull().default('pending'),
  createdAt: text('created_at').notNull(),
})

export const products = pgTable('products', {
  id: text().primaryKey(),
  name: text().notNull(),
  category: text().notNull(),
  unit: text().notNull(),
  price: integer().notNull(),
  image: text().notNull(),
  featured: boolean().notNull().default(false),
  position: integer().notNull().default(100),
  sellerId: text('seller_id').references(() => sellerApplications.id),
})

export const storeSettings = pgTable('store_settings', {
  id: text().primaryKey(),
  whatsappPhone: text('whatsapp_phone').notNull(),
})


export const customerComplaints = pgTable('customer_complaints', {
  id: text().primaryKey(),
  reference: text().notNull().unique(),
  customerName: text('customer_name').notNull(),
  email: text().notNull(),
  phone: text().notNull(),
  orderReference: text('order_reference').notNull().default(''),
  subject: text().notNull(),
  message: text().notNull(),
  status: text().notNull().default('open'),
  createdAt: text('created_at').notNull(),
})


export const orders = pgTable('orders', {
  id: text().primaryKey(),
  reference: text().notNull().unique(),
  customerName: text('customer_name').notNull(),
  phone: text().notNull(),
  address: text().notNull(),
  city: text().notNull(),
  pincode: text().notNull(),
  customerId: text('customer_id'),
  razorpayOrderId: text('razorpay_order_id'),
  razorpayPaymentId: text('razorpay_payment_id'),
  shippingCarrier: text('shipping_carrier'),
  trackingNumber: text('tracking_number'),
  trackingUrl: text('tracking_url'),
  items: text().notNull(),
  subtotal: integer().notNull(),
  paymentMethod: text('payment_method').notNull().default('cash_on_delivery'),
  paymentStatus: text('payment_status').notNull().default('pending'),
  status: text().notNull().default('placed'),
  createdAt: text('created_at').notNull(),
})


export const sellerOrderStatuses = pgTable('seller_order_statuses', {
  id: text().primaryKey(),
  orderId: text('order_id').notNull().references(() => orders.id),
  sellerId: text('seller_id').notNull().references(() => sellerApplications.id),
  status: text().notNull().default('confirmed'),
  updatedAt: text('updated_at').notNull(),
}, (table) => [
  uniqueIndex('seller_order_statuses_order_seller_idx').on(table.orderId, table.sellerId),
])


export const sellerCommissionEntries = pgTable('seller_commission_entries', {
  id: text().primaryKey(),
  orderId: text('order_id').notNull().references(() => orders.id),
  sellerId: text('seller_id').notNull().references(() => sellerApplications.id),
  grossAmount: integer('gross_amount').notNull(),
  commissionAmount: integer('commission_amount').notNull(),
  commissionTaxAmount: integer('commission_tax_amount').notNull().default(0),
  platformBorneCommissionTaxAmount: integer('platform_borne_commission_tax_amount').notNull().default(0),
  sellerAmount: integer('seller_amount').notNull(),
  status: text().notNull().default('earned'),
  payoutId: text('payout_id'),
  createdAt: text('created_at').notNull(),
}, (table) => [
  uniqueIndex('seller_commission_entries_order_seller_idx').on(table.orderId, table.sellerId),
])


export const sellerPayouts = pgTable('seller_payouts', {
  id: text().primaryKey(),
  sellerId: text('seller_id').notNull().references(() => sellerApplications.id),
  amount: integer().notNull(),
  status: text().notNull().default('requested'),
  paymentReference: text('payment_reference'),
  requestedAt: text('requested_at').notNull(),
  paidAt: text('paid_at'),
})
