import { boolean, integer, pgTable, text } from 'drizzle-orm/pg-core'

export const products = pgTable('products', {
  id: text().primaryKey(),
  name: text().notNull(),
  category: text().notNull(),
  unit: text().notNull(),
  price: integer().notNull(),
  image: text().notNull(),
  featured: boolean().notNull().default(false),
  position: integer().notNull().default(100),
})

export const storeSettings = pgTable('store_settings', {
  id: text().primaryKey(),
  whatsappPhone: text('whatsapp_phone').notNull(),
})
