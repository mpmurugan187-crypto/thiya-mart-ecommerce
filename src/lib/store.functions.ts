import { createServerFn } from '@tanstack/react-start'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { setResponseHeader } from '@tanstack/react-start/server'
import { getUser } from '@netlify/identity'
import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../../db/index'
import { customerComplaints, orders, products, sellerApplications, sellerCommissionEntries, sellerOrderStatuses, sellerPayouts, storeSettings } from '../../db/schema'
import { categories, sampleProducts } from '@/data/products'

const OWNER_ID = '6b2f6af2b7db06332dda2bbc'
const STORE_ID = 'thiya-mart'

type NetlifyRuntime = typeof globalThis & {
  Netlify?: { context?: { user?: { id: string } } | null }
}

async function adminIdentity() {
  const owner = (globalThis as NetlifyRuntime).Netlify?.context?.user?.id === OWNER_ID
  if (owner) return { access: 'owner' } as const

  const user = await getUser()
  return { access: user?.roles?.includes('admin') ? 'admin' : user ? 'denied' : 'guest' } as const
}

async function requireAdmin() {
  const identity = await adminIdentity()
  if (identity.access !== 'owner' && identity.access !== 'admin') {
    throw new Error('Administrator access is required.')
  }
}

async function readStore() {
  const [items, [settings]] = await Promise.all([
    getDb().select({
      id: products.id,
      name: products.name,
      category: products.category,
      unit: products.unit,
      price: products.price,
      image: products.image,
      featured: products.featured,
      position: products.position,
      sellerId: products.sellerId,
      sellerName: sellerApplications.businessName,
    }).from(products)
      .leftJoin(sellerApplications, eq(products.sellerId, sellerApplications.id))
      .orderBy(desc(products.featured), asc(products.position), asc(products.name)),
    getDb().select().from(storeSettings).where(eq(storeSettings.id, STORE_ID)).limit(1),
  ])
  return { products: items, whatsappPhone: settings?.whatsappPhone ?? '', available: true }
}

export const getStore = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'no-store')
  try {
    return await readStore()
  } catch {
    return { products: sampleProducts, whatsappPhone: '', available: false }
  }
})

export const getAdmin = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const identity = await adminIdentity()
  if (identity.access === 'guest' || identity.access === 'denied') {
    return { ...identity, store: null }
  }
  return { ...identity, store: await readStore() }
})

const productInput = z.object({
  id: z.string().min(1).max(80).optional(),
  name: z.string().trim().min(2).max(100),
  category: z.enum(categories.map((category) => category.id)),
  unit: z.string().trim().min(1).max(36),
  price: z.number().int().min(1).max(10000000),
  image: z.string().trim().max(600).refine((value) => {
    if (/^\/img\/[a-z0-9-]+\.(webp|jpe?g|png)$/i.test(value)) return true
    try {
      const url = new URL(value)
      return url.protocol === 'https:' && !url.username && !url.password
    } catch {
      return false
    }
  }, 'Choose a store image or enter an HTTPS image URL.'),
  featured: z.boolean(),
})

export const saveProduct = createServerFn({ method: 'POST' })
  .validator(productInput)
  .handler(async ({ data: { id, ...fields } }) => {
    await requireAdmin()
    if (id) {
      const [updated] = await getDb().update(products).set(fields).where(eq(products.id, id)).returning({ id: products.id })
      if (!updated) throw new Error('This product has already been removed.')
    } else {
      await getDb().insert(products).values({ ...fields, id: crypto.randomUUID() })
    }
    return { success: true }
  })

export const removeProduct = createServerFn({ method: 'POST' })
  .validator(z.string().min(1).max(80))
  .handler(async ({ data: id }) => {
    await requireAdmin()
    await getDb().delete(products).where(eq(products.id, id))
    return { success: true }
  })

export const saveWhatsAppPhone = createServerFn({ method: 'POST' })
  .validator(z.string().regex(/^91[6-9]\d{9}$/))
  .handler(async ({ data: whatsappPhone }) => {
    await requireAdmin()
    await getDb().insert(storeSettings).values({ id: STORE_ID, whatsappPhone })
      .onConflictDoUpdate({ target: storeSettings.id, set: { whatsappPhone } })
    return { success: true }
  })


const sellerApplicationInput = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  businessName: z.string().trim().min(2).max(120),
  businessType: z.enum(['individual', 'proprietorship', 'partnership', 'company', 'other']),
  address: z.string().trim().min(10).max(500),
  acceptedTerms: z.boolean().refine((accepted) => accepted, 'You must accept the seller terms.'),
})

export const submitSellerApplication = createServerFn({ method: 'POST' })
  .validator(sellerApplicationInput)
  .handler(async ({ data }) => {
    const id = crypto.randomUUID()
    const reference = `TM-SLR-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`
    await getDb().insert(sellerApplications).values({
      id,
      reference,
      fullName: data.fullName,
      email: data.email.toLowerCase(),
      phone: data.phone,
      businessName: data.businessName,
      businessType: data.businessType,
      address: data.address,
      termsAcceptedAt: new Date().toISOString(),
      termsVersion: 'seller-terms-v3-2026-12-28',
      status: 'pending',
      createdAt: new Date().toISOString(),
    })
    return { success: true, reference }
  })



async function requireApprovedSeller() {
  const user = await getUser()
  const email = user?.email?.trim().toLowerCase()
  if (!user || !email) throw new Error('Sign in with your approved seller account.')
  const [application] = await getDb().select().from(sellerApplications)
    .where(and(eq(sellerApplications.email, email), eq(sellerApplications.status, 'approved'))).limit(1)
  if (!application || application.status !== 'approved') {
    throw new Error('An approved THIYA MART seller application is required.')
  }
  return { user, application }
}

export const getSellerDashboard = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const user = await getUser()
  if (!user) return { access: 'guest' as const, application: null, products: [] }
  const email = user.email?.trim().toLowerCase()
  if (!email) return { access: 'pending' as const, application: null, products: [] }
  const [application] = await getDb().select().from(sellerApplications)
    .where(and(eq(sellerApplications.email, email), eq(sellerApplications.status, 'approved'))).limit(1)
  if (!application) {
    const [pendingApplication] = await getDb().select().from(sellerApplications)
      .where(eq(sellerApplications.email, email)).limit(1)
    return { access: 'pending' as const, application: pendingApplication ?? null, products: [] }
  }
  const items = await getDb().select().from(products)
    .where(eq(products.sellerId, application.id))
    .orderBy(desc(products.featured), asc(products.position), asc(products.name))
  return { access: 'seller' as const, application, products: items }
})

const sellerOrderStatusInput = z.object({
  orderId: z.string().uuid(),
  status: z.enum(['confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
})

export const updateSellerOrderStatus = createServerFn({ method: 'POST' })
  .validator(sellerOrderStatusInput)
  .handler(async ({ data }) => {
    const { application } = await requireApprovedSeller()
    const [order] = await getDb().select({ items: orders.items }).from(orders)
      .where(eq(orders.id, data.orderId)).limit(1)
    if (!order) throw new Error('Order not found.')
    let items: Array<{ sellerId?: string | null }> = []
    try {
      const parsed: unknown = JSON.parse(order.items)
      if (Array.isArray(parsed)) items = parsed
    } catch {
      throw new Error('Order item data is invalid.')
    }
    if (!items.some((item) => item.sellerId === application.id)) {
      throw new Error('You cannot update an order that does not contain your products.')
    }
    await getDb().insert(sellerOrderStatuses).values({
      id: crypto.randomUUID(),
      orderId: data.orderId,
      sellerId: application.id,
      status: data.status,
      updatedAt: new Date().toISOString(),
    }).onConflictDoUpdate({
      target: [sellerOrderStatuses.orderId, sellerOrderStatuses.sellerId],
      set: { status: data.status, updatedAt: new Date().toISOString() },
    })
    return { success: true }
  })

export const getSellerOrders = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const { application } = await requireApprovedSeller()
  const [recentOrders, statuses] = await Promise.all([
    getDb().select().from(orders).orderBy(desc(orders.createdAt)).limit(100),
    getDb().select().from(sellerOrderStatuses).where(eq(sellerOrderStatuses.sellerId, application.id)),
  ])
  const statusByOrder = new Map(statuses.map((entry) => [entry.orderId, entry.status]))
  return recentOrders.flatMap((order) => {
    let allItems: Array<{
      productId: string
      name: string
      unit: string
      unitPrice: number
      quantity: number
      sellerId: string | null
    }> = []
    try {
      const parsed: unknown = JSON.parse(order.items)
      if (Array.isArray(parsed)) allItems = parsed
    } catch {
      return []
    }
    const sellerItems = allItems.filter((item) => item.sellerId === application.id)
    if (!sellerItems.length) return []
    return [{
      id: order.id,
      reference: order.reference,
      customerName: order.customerName,
      phone: order.phone,
      address: order.address,
      city: order.city,
      pincode: order.pincode,
      status: statusByOrder.get(order.id) ?? 'awaiting_seller',
      marketplaceStatus: order.status,
      createdAt: order.createdAt,
      items: sellerItems,
      subtotal: sellerItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    }]
  })
})

export const saveSellerProduct = createServerFn({ method: 'POST' })
  .validator(productInput)
  .handler(async ({ data: { id, featured: _requestedFeatured, ...fields } }) => {
    const { application } = await requireApprovedSeller()
    // Featured placement is controlled by marketplace administrators, never by sellers.
    if (id) {
      const [updated] = await getDb().update(products).set({ ...fields, featured: false })
        .where(and(eq(products.id, id), eq(products.sellerId, application.id))).returning({ id: products.id })
      if (!updated) throw new Error('You can only edit your own products.')
    } else {
      await getDb().insert(products).values({ ...fields, featured: false, id: crypto.randomUUID(), sellerId: application.id })
    }
    return { success: true }
  })

export const removeSellerProduct = createServerFn({ method: 'POST' })
  .validator(z.string().min(1).max(80))
  .handler(async ({ data: id }) => {
    const { application } = await requireApprovedSeller()
    const [removed] = await getDb().delete(products)
      .where(and(eq(products.id, id), eq(products.sellerId, application.id)))
      .returning({ id: products.id })
    if (!removed) throw new Error('Product not found.')
    return { success: true }
  })

export const getSellerApplications = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  await requireAdmin()
  return getDb().select().from(sellerApplications).orderBy(desc(sellerApplications.createdAt))
})

const sellerReviewInput = z.object({
  id: z.string().uuid(),
  status: z.enum(['approved', 'rejected']),
})

export const reviewSellerApplication = createServerFn({ method: 'POST' })
  .validator(sellerReviewInput)
  .handler(async ({ data }) => {
    await requireAdmin()
    const [updated] = await getDb().update(sellerApplications)
      .set({ status: data.status })
      .where(eq(sellerApplications.id, data.id))
      .returning({ id: sellerApplications.id })
    if (!updated) throw new Error('Seller application not found.')
    return { success: true }
  })


const complaintInput = z.object({
  customerName: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  orderReference: z.string().trim().max(80).optional().default(''),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
})

export const submitCustomerComplaint = createServerFn({ method: 'POST' })
  .validator(complaintInput)
  .handler(async ({ data }) => {
    const id = crypto.randomUUID()
    const reference = `TM-CMP-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`
    await getDb().insert(customerComplaints).values({
      id, reference, customerName: data.customerName,
      email: data.email.toLowerCase(), phone: data.phone,
      orderReference: data.orderReference ?? '', subject: data.subject,
      message: data.message, status: 'open', createdAt: new Date().toISOString(),
    })
    return { success: true, reference }
  })

export const getCustomerComplaints = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  await requireAdmin()
  return getDb().select().from(customerComplaints).orderBy(desc(customerComplaints.createdAt))
})

const complaintStatusInput = z.object({
  id: z.string().uuid(),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
})

export const updateComplaintStatus = createServerFn({ method: 'POST' })
  .validator(complaintStatusInput)
  .handler(async ({ data }) => {
    await requireAdmin()
    const [updated] = await getDb().update(customerComplaints)
      .set({ status: data.status })
      .where(eq(customerComplaints.id, data.id))
      .returning({ id: customerComplaints.id })
    if (!updated) throw new Error('Complaint not found.')
    return { success: true }
  })


const complaintLookupInput = z.string().trim().toUpperCase()
  .regex(/^TM-CMP-[A-Z0-9-]{8,60}$/, 'Enter a valid THIYA MART complaint reference.')

export const getComplaintStatus = createServerFn({ method: 'GET' })
  .validator(complaintLookupInput)
  .handler(async ({ data: reference }) => {
    setResponseHeader('Cache-Control', 'private, no-store')
    const [complaint] = await getDb().select({
      reference: customerComplaints.reference,
      status: customerComplaints.status,
      createdAt: customerComplaints.createdAt,
    }).from(customerComplaints).where(eq(customerComplaints.reference, reference)).limit(1)
    return complaint ?? null
  })


const placeOrderInput = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  address: z.string().trim().min(5).max(240),
  city: z.string().trim().min(2).max(60),
  pincode: z.string().regex(/^[1-9]\d{5}$/),
  items: z.array(z.object({
    productId: z.string().min(1).max(80),
    quantity: z.number().int().min(1).max(20),
  })).min(1).max(50),
})

export const placeCashOnDeliveryOrder = createServerFn({ method: 'POST' })
  .validator(placeOrderInput)
  .handler(async ({ data }) => {
    const uniqueIds = [...new Set(data.items.map((item) => item.productId))]
    if (uniqueIds.length !== data.items.length) throw new Error('Duplicate cart items are not allowed.')
    const catalog = await getDb().select({
      id: products.id,
      name: products.name,
      unit: products.unit,
      price: products.price,
      sellerId: products.sellerId,
      sellerName: sellerApplications.businessName,
    }).from(products)
      .leftJoin(sellerApplications, eq(products.sellerId, sellerApplications.id))
      .where(inArray(products.id, uniqueIds))
    if (catalog.length !== uniqueIds.length) throw new Error('One or more products are no longer available.')
    const byId = new Map(catalog.map((item) => [item.id, item]))
    const snapshot = data.items.map((line) => {
      const product = byId.get(line.productId)
      if (!product) throw new Error('A product is no longer available.')
      return {
        productId: product.id,
        name: product.name,
        unit: product.unit,
        unitPrice: product.price,
        quantity: line.quantity,
        sellerId: product.sellerId,
        sellerName: product.sellerName ?? 'THIYA MART',
      }
    })
    const subtotal = snapshot.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    if (!Number.isSafeInteger(subtotal) || subtotal < 1 || subtotal > 100000000) {
      throw new Error('The order total is outside the permitted range.')
    }
    const id = crypto.randomUUID()
    const reference = `TM-ORD-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`
    await getDb().insert(orders).values({
      id,
      reference,
      customerName: data.customerName,
      phone: data.phone,
      address: data.address,
      city: data.city,
      pincode: data.pincode,
      customerId: (await getUser())?.id ?? null,
      items: JSON.stringify(snapshot),
      subtotal,
      paymentMethod: 'cash_on_delivery',
      paymentStatus: 'pending',
      status: 'placed',
      createdAt: new Date().toISOString(),
    })
    return { success: true, reference, subtotal }
  })



const razorpayPaymentInput = placeOrderInput

export const createRazorpayOrder = createServerFn({ method: 'POST' })
  .validator(razorpayPaymentInput)
  .handler(async ({ data }) => {
    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keyId || !keySecret) throw new Error('Online payment is not configured yet. Please use Cash on Delivery.')

    const uniqueIds = [...new Set(data.items.map((item) => item.productId))]
    if (uniqueIds.length !== data.items.length) throw new Error('Duplicate cart items are not allowed.')
    const catalog = await getDb().select({
      id: products.id, name: products.name, unit: products.unit, price: products.price,
      sellerId: products.sellerId, sellerName: sellerApplications.businessName,
    }).from(products)
      .leftJoin(sellerApplications, eq(products.sellerId, sellerApplications.id))
      .where(inArray(products.id, uniqueIds))
    if (catalog.length !== uniqueIds.length) throw new Error('One or more products are no longer available.')
    const byId = new Map(catalog.map((item) => [item.id, item]))
    const snapshot = data.items.map((line) => {
      const product = byId.get(line.productId)
      if (!product) throw new Error('A product is no longer available.')
      return {
        productId: product.id, name: product.name, unit: product.unit,
        unitPrice: product.price, quantity: line.quantity, sellerId: product.sellerId,
        sellerName: product.sellerName ?? 'THIYA MART',
      }
    })
    const subtotal = snapshot.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    if (!Number.isSafeInteger(subtotal) || subtotal < 100 || subtotal > 100000000) {
      throw new Error('The online payment total must be between ₹1 and ₹10,00,000.')
    }
    const id = crypto.randomUUID()
    const reference = `TM-ORD-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`
    const apiResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: subtotal, currency: 'INR', receipt: reference, notes: { thiya_reference: reference } }),
    })
    if (!apiResponse.ok) throw new Error('Razorpay could not create the payment order. Please retry or choose Cash on Delivery.')
    const razorpayOrder = await apiResponse.json() as { id?: string; amount?: number; currency?: string }
    if (!razorpayOrder.id || razorpayOrder.amount !== subtotal || razorpayOrder.currency !== 'INR') {
      throw new Error('Razorpay returned an invalid payment order.')
    }
    await getDb().insert(orders).values({
      id, reference, customerName: data.customerName, phone: data.phone,
      address: data.address, city: data.city, pincode: data.pincode,
      customerId: (await getUser())?.id ?? null,
      items: JSON.stringify(snapshot), subtotal,
      paymentMethod: 'razorpay', paymentStatus: 'pending', status: 'placed',
      razorpayOrderId: razorpayOrder.id, createdAt: new Date().toISOString(),
    })
    return { keyId, razorpayOrderId: razorpayOrder.id, amount: subtotal, currency: 'INR' as const, reference, customerName: data.customerName, phone: data.phone }
  })

const verifyRazorpayPaymentInput = z.object({
  reference: z.string().min(12).max(80),
  razorpayOrderId: z.string().min(5).max(100),
  razorpayPaymentId: z.string().min(5).max(100),
  razorpaySignature: z.string().regex(/^[a-f0-9]{64}$/i),
})

export const verifyRazorpayPayment = createServerFn({ method: 'POST' })
  .validator(verifyRazorpayPaymentInput)
  .handler(async ({ data }) => {
    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keyId || !keySecret) throw new Error('Online payment is not configured.')
    const [order] = await getDb().select().from(orders)
      .where(eq(orders.reference, data.reference)).limit(1)
    if (!order || order.paymentMethod !== 'razorpay' || order.razorpayOrderId !== data.razorpayOrderId) {
      throw new Error('Payment order could not be verified.')
    }
    if (order.paymentStatus === 'paid' && order.razorpayPaymentId === data.razorpayPaymentId) {
      return { success: true, reference: order.reference }
    }
    if (order.paymentStatus !== 'pending') throw new Error('This order is not awaiting payment.')
    const expected = createHmac('sha256', keySecret)
      .update(`${order.razorpayOrderId}|${data.razorpayPaymentId}`)
      .digest()
    const received = Buffer.from(data.razorpaySignature, 'hex')
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
      throw new Error('Payment signature is invalid.')
    }
    const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(data.razorpayPaymentId)}`, {
      headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}` },
    })
    if (!paymentResponse.ok) throw new Error('Could not confirm payment status with Razorpay.')
    const payment = await paymentResponse.json() as { order_id?: string; amount?: number; currency?: string; status?: string }
    if (payment.order_id !== order.razorpayOrderId || payment.amount !== order.subtotal || payment.currency !== 'INR' || payment.status !== 'captured') {
      throw new Error('Razorpay has not confirmed a captured payment for this order.')
    }
    const [updated] = await getDb().update(orders).set({
      paymentStatus: 'paid', status: 'confirmed', razorpayPaymentId: data.razorpayPaymentId,
    }).where(and(eq(orders.id, order.id), eq(orders.paymentStatus, 'pending'))).returning({ id: orders.id })
    if (!updated) {
      const [latest] = await getDb().select({ paymentStatus: orders.paymentStatus, razorpayPaymentId: orders.razorpayPaymentId })
        .from(orders).where(eq(orders.id, order.id)).limit(1)
      if (latest?.paymentStatus !== 'paid' || latest.razorpayPaymentId !== data.razorpayPaymentId) {
        throw new Error('Payment was received but the order update needs support review.')
      }
    }
    await createCommissionEntriesForOrder(order.id)
    return { success: true, reference: order.reference }
  })

export const getCustomerAccountOrders = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const user = await getUser()
  if (!user) return { access: 'guest' as const, email: null, orders: [] }
  const customerOrders = await getDb().select({
    id: orders.id,
    reference: orders.reference,
    customerName: orders.customerName,
    phone: orders.phone,
    address: orders.address,
    city: orders.city,
    pincode: orders.pincode,
    items: orders.items,
    subtotal: orders.subtotal,
    paymentMethod: orders.paymentMethod,
    paymentStatus: orders.paymentStatus,
    status: orders.status,
    createdAt: orders.createdAt,
  }).from(orders).where(eq(orders.customerId, user.id)).orderBy(desc(orders.createdAt)).limit(100)
  return { access: 'customer' as const, email: user.email ?? null, orders: customerOrders }
})

export const getAdminOrders = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  await requireAdmin()
  return getDb().select().from(orders).orderBy(desc(orders.createdAt))
})


async function createCommissionEntriesForOrder(orderId: string) {
  const [order] = await getDb().select().from(orders).where(eq(orders.id, orderId)).limit(1)
  if (!order || order.status !== 'delivered' || order.paymentStatus !== 'paid') return
  let items: Array<{ sellerId?: string | null; unitPrice?: number; quantity?: number }> = []
  try {
    const parsed: unknown = JSON.parse(order.items)
    if (Array.isArray(parsed)) items = parsed
  } catch {
    throw new Error('Order item data is invalid; commission entries were not created.')
  }
  const totals = new Map<string, number>()
  for (const item of items) {
    if (!item.sellerId) continue
    const lineTotal = Number(item.unitPrice) * Number(item.quantity)
    if (!Number.isSafeInteger(lineTotal) || lineTotal < 0) {
      throw new Error('Order contains invalid item amounts; commission entries were not created.')
    }
    totals.set(item.sellerId, (totals.get(item.sellerId) ?? 0) + lineTotal)
  }
  const createdAt = new Date().toISOString()
  for (const [sellerId, grossAmount] of totals) {
    const commissionAmount = Math.round(grossAmount * 0.05)
    // Business rule requested by the owner: consider the seller's cumulative marketplace commission for this UTC calendar month.
    // ₹1,00,000 = 10,000,000 paise. The 18% rate is provisional and must be confirmed by a GST professional before production.
    const now = new Date(createdAt)
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString()
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString()
    const monthEntries = await getDb().select({
      commissionAmount: sellerCommissionEntries.commissionAmount,
      createdAt: sellerCommissionEntries.createdAt,
    }).from(sellerCommissionEntries).where(eq(sellerCommissionEntries.sellerId, sellerId))
    const commissionAlreadyThisMonth = monthEntries
      .filter((entry) => entry.createdAt >= monthStart && entry.createdAt < monthEnd)
      .reduce((sum, entry) => sum + entry.commissionAmount, 0)
    const monthlyCommissionAfterThisSale = commissionAlreadyThisMonth + commissionAmount
    const commissionTaxAmount = Math.round(commissionAmount * 0.18)
    // Below ₹1,00,000 monthly commission: seller bears this commission tax.
    // At/above ₹1,00,000: THIYA MART bears it; do not deduct it from seller settlement.
    const sellerBorneCommissionTaxAmount = monthlyCommissionAfterThisSale < 10_000_000
      ? commissionTaxAmount
      : 0
    await getDb().insert(sellerCommissionEntries).values({
      id: crypto.randomUUID(),
      orderId,
      sellerId,
      grossAmount,
      commissionAmount,
      commissionTaxAmount,
      platformBorneCommissionTaxAmount: commissionTaxAmount - sellerBorneCommissionTaxAmount,
      sellerAmount: grossAmount - commissionAmount - sellerBorneCommissionTaxAmount,
      status: 'earned',
      createdAt,
    }).onConflictDoNothing({
      target: [sellerCommissionEntries.orderId, sellerCommissionEntries.sellerId],
    })
  }
}

export const getAdminCommissions = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  await requireAdmin()
  return getDb().select({
    id: sellerCommissionEntries.id,
    orderReference: orders.reference,
    sellerName: sellerApplications.businessName,
    grossAmount: sellerCommissionEntries.grossAmount,
    commissionAmount: sellerCommissionEntries.commissionAmount,
    commissionTaxAmount: sellerCommissionEntries.commissionTaxAmount,
    platformBorneCommissionTaxAmount: sellerCommissionEntries.platformBorneCommissionTaxAmount,
    sellerAmount: sellerCommissionEntries.sellerAmount,
    status: sellerCommissionEntries.status,
    createdAt: sellerCommissionEntries.createdAt,
  }).from(sellerCommissionEntries)
    .innerJoin(orders, eq(sellerCommissionEntries.orderId, orders.id))
    .innerJoin(sellerApplications, eq(sellerCommissionEntries.sellerId, sellerApplications.id))
    .orderBy(desc(sellerCommissionEntries.createdAt))
})



export const getSellerPayoutData = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const { application } = await requireApprovedSeller()
  const [entries, payouts] = await Promise.all([
    getDb().select({
      id: sellerCommissionEntries.id,
      orderId: sellerCommissionEntries.orderId,
      grossAmount: sellerCommissionEntries.grossAmount,
      commissionAmount: sellerCommissionEntries.commissionAmount,
      commissionTaxAmount: sellerCommissionEntries.commissionTaxAmount,
      platformBorneCommissionTaxAmount: sellerCommissionEntries.platformBorneCommissionTaxAmount,
      sellerAmount: sellerCommissionEntries.sellerAmount,
      status: sellerCommissionEntries.status,
      createdAt: sellerCommissionEntries.createdAt,
    }).from(sellerCommissionEntries).where(eq(sellerCommissionEntries.sellerId, application.id))
      .orderBy(desc(sellerCommissionEntries.createdAt)),
    getDb().select().from(sellerPayouts).where(eq(sellerPayouts.sellerId, application.id))
      .orderBy(desc(sellerPayouts.requestedAt)),
  ])
  return {
    availableAmount: entries.filter((entry) => entry.status === 'earned').reduce((sum, entry) => sum + entry.sellerAmount, 0),
    entries,
    payouts,
  }
})

export const requestSellerPayout = createServerFn({ method: 'POST' }).handler(async () => {
  const { application } = await requireApprovedSeller()
  return getDb().transaction(async (tx) => {
    const payoutId = crypto.randomUUID()
    const requestedAt = new Date().toISOString()
    const claimedEntries = await tx.update(sellerCommissionEntries)
      .set({ status: 'requested', payoutId })
      .where(and(eq(sellerCommissionEntries.sellerId, application.id), eq(sellerCommissionEntries.status, 'earned')))
      .returning({ sellerAmount: sellerCommissionEntries.sellerAmount })
    const amount = claimedEntries.reduce((sum, entry) => sum + entry.sellerAmount, 0)
    if (amount <= 0) throw new Error('There is no available balance to request.')
    await tx.insert(sellerPayouts).values({
      id: payoutId,
      sellerId: application.id,
      amount,
      status: 'requested',
      paymentReference: null,
      requestedAt,
      paidAt: null,
    })
    return { success: true, amount }
  })
})

export const getAdminPayouts = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  await requireAdmin()
  return getDb().select({
    id: sellerPayouts.id,
    sellerId: sellerPayouts.sellerId,
    sellerName: sellerApplications.businessName,
    sellerEmail: sellerApplications.email,
    sellerPhone: sellerApplications.phone,
    amount: sellerPayouts.amount,
    status: sellerPayouts.status,
    paymentReference: sellerPayouts.paymentReference,
    requestedAt: sellerPayouts.requestedAt,
    paidAt: sellerPayouts.paidAt,
  }).from(sellerPayouts)
    .innerJoin(sellerApplications, eq(sellerPayouts.sellerId, sellerApplications.id))
    .orderBy(desc(sellerPayouts.requestedAt))
})

const payoutPaidInput = z.object({
  id: z.string().uuid(),
  paymentReference: z.string().trim().min(3).max(100),
})

export const markSellerPayoutPaid = createServerFn({ method: 'POST' })
  .validator(payoutPaidInput)
  .handler(async ({ data }) => {
    await requireAdmin()
    return getDb().transaction(async (tx) => {
      const [updated] = await tx.update(sellerPayouts)
        .set({ status: 'paid', paymentReference: data.paymentReference, paidAt: new Date().toISOString() })
        .where(and(eq(sellerPayouts.id, data.id), eq(sellerPayouts.status, 'requested')))
        .returning({ id: sellerPayouts.id })
      if (!updated) throw new Error('This payout is no longer awaiting payment.')
      await tx.update(sellerCommissionEntries)
        .set({ status: 'paid' })
        .where(eq(sellerCommissionEntries.payoutId, data.id))
      return { success: true }
    })
  })

export const markCashOnDeliveryCollected = createServerFn({ method: 'POST' })
  .validator(z.string().uuid())
  .handler(async ({ data: orderId }) => {
    await requireAdmin()
    const [updated] = await getDb().update(orders).set({ paymentStatus: 'paid' })
      .where(and(eq(orders.id, orderId), eq(orders.paymentMethod, 'cash_on_delivery'), eq(orders.paymentStatus, 'pending')))
      .returning({ id: orders.id })
    if (!updated) throw new Error('Only pending Cash on Delivery orders can be marked as collected.')
    await createCommissionEntriesForOrder(orderId)
    return { success: true }
  })

const orderStatusInput = z.object({
  id: z.string().uuid(),
  status: z.enum(['placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
})

export const updateOrderStatus = createServerFn({ method: 'POST' })
  .validator(orderStatusInput)
  .handler(async ({ data }) => {
    await requireAdmin()
    const [updated] = await getDb().update(orders).set({ status: data.status })
      .where(eq(orders.id, data.id)).returning({ id: orders.id })
    if (!updated) throw new Error('Order not found.')
    await createCommissionEntriesForOrder(data.id)
    return { success: true }
  })



const orderShippingInput = z.object({
  id: z.string().uuid(),
  carrier: z.string().trim().max(100).optional().default(''),
  trackingNumber: z.string().trim().max(100).optional().default(''),
  trackingUrl: z.string().trim().max(500).optional().default('').refine((value) => {
    if (!value) return true
    try { return new URL(value).protocol === 'https:' } catch { return false }
  }, 'Tracking link must use HTTPS.'),
})

export const updateOrderShipping = createServerFn({ method: 'POST' })
  .validator(orderShippingInput)
  .handler(async ({ data }) => {
    await requireAdmin()
    const [updated] = await getDb().update(orders).set({
      shippingCarrier: data.carrier,
      trackingNumber: data.trackingNumber,
      trackingUrl: data.trackingUrl,
    }).where(eq(orders.id, data.id)).returning({ id: orders.id })
    if (!updated) throw new Error('Order not found.')
    return { success: true }
  })

const orderLookupInput = z.string().trim().toUpperCase()
  .regex(/^TM-ORD-[A-Z0-9-]{8,60}$/, 'Enter a valid THIYA MART order reference.')

export const getOrderStatus = createServerFn({ method: 'GET' })
  .validator(orderLookupInput)
  .handler(async ({ data: reference }) => {
    setResponseHeader('Cache-Control', 'private, no-store')
    const [order] = await getDb().select({
      reference: orders.reference,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      paymentStatus: orders.paymentStatus,
      shippingCarrier: orders.shippingCarrier,
      trackingNumber: orders.trackingNumber,
      trackingUrl: orders.trackingUrl,
      createdAt: orders.createdAt,
    }).from(orders).where(eq(orders.reference, reference)).limit(1)
    return order ?? null
  })
