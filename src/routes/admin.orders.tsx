import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { formatPrice } from '@/data/products'
import { getAdmin, getAdminOrders, markCashOnDeliveryCollected, updateOrderShipping, updateOrderStatus } from '@/lib/store.functions'

export const Route = createFileRoute('/admin/orders')({
  head: () => ({ meta: [{ title: 'Marketplace orders | THIYA MART' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const admin = await getAdmin()
    if (!admin.store) return { access: admin.access, orders: [] as Awaited<ReturnType<typeof getAdminOrders>> }
    return { access: admin.access, orders: await getAdminOrders() }
  },
  component: AdminOrdersPage,
})

type OrderStatus = 'placed' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
type OrderLine = { name: string; unit: string; unitPrice: number; quantity: number; sellerName: string }

function AdminOrdersPage() {
  const { access, orders } = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  if (access !== 'owner' && access !== 'admin') return <main className="container inner-page"><section className="panel"><h1>Admin sign-in required</h1><Link className="button button-primary" to="/admin">Open admin sign-in</Link></section></main>
  async function saveShipping(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setBusy(id); setError('')
    try {
      await updateOrderShipping({ data: {
        id, carrier: String(values.get('carrier') ?? ''),
        trackingNumber: String(values.get('trackingNumber') ?? ''),
        trackingUrl: String(values.get('trackingUrl') ?? ''),
      } })
      await router.invalidate()
    } catch { setError('Could not save shipment details. Use a valid HTTPS tracking link.') }
    finally { setBusy('') }
  }
  async function markCollected(id: string) {
    setBusy(id); setError('')
    try { await markCashOnDeliveryCollected({ data: id }); await router.invalidate() }
    catch { setError('Could not confirm COD collection. Check the order payment status.') }
    finally { setBusy('') }
  }
  async function change(id: string, status: OrderStatus) {
    setBusy(id); setError('')
    try { await updateOrderStatus({ data: { id, status } }); await router.invalidate() }
    catch { setError('Could not update order status. Please try again.') }
    finally { setBusy('') }
  }
  return <main className="container inner-page">
    <Link to="/admin" className="text-link back-link">← Back to admin</Link>
    <div className="page-heading"><div><h1>Marketplace orders</h1><p>Manage customer orders and fulfilment status.</p></div><span>{orders.length} orders</span></div>
    {error && <p className="error-text" role="alert">{error}</p>}
    {orders.length === 0 ? <section className="panel"><h2>No orders yet</h2></section> : <div className="field-stack">
      {orders.map(order => {
        let lines: OrderLine[] = []
        try { lines = JSON.parse(order.items) as OrderLine[] } catch { /* malformed legacy snapshot */ }
        return <section className="panel" key={order.id} style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}><h2>{order.reference}</h2><strong>{formatPrice(order.subtotal)}</strong></div>
          <p><strong>Customer:</strong> {order.customerName} · <a href={`tel:${order.phone}`}>{order.phone}</a></p>
          <p><strong>Delivery:</strong> {order.address}, {order.city}, Tamil Nadu {order.pincode}</p>
          <ul>{lines.map((line, index) => <li key={index}>{line.name} ({line.unit}) × {line.quantity} · {line.sellerName}</li>)}</ul>
          <p><strong>Payment:</strong> {order.paymentMethod === 'cash_on_delivery' ? 'Cash on Delivery' : 'Razorpay Online'} · {order.paymentStatus}</p>
          {order.paymentMethod === 'cash_on_delivery' && order.paymentStatus === 'pending' && <button className="button button-secondary" type="button" disabled={!!busy} onClick={() => void markCollected(order.id)}>Confirm COD money collected</button>}
          <p><small>Placed: {new Date(order.createdAt).toLocaleString()}</small></p>
          <label>Order status<select value={order.status} disabled={busy === order.id || !!busy} onChange={event => void change(order.id, event.currentTarget.value as OrderStatus)}>
            <option value="placed">Placed</option><option value="confirmed">Confirmed</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option>
          </select></label>
          <form className="field-stack" style={{ marginTop: 14 }} onSubmit={event => void saveShipping(event, order.id)}>
            <h3>Shipping & tracking</h3>
            <label>Courier / carrier<input name="carrier" defaultValue={order.shippingCarrier ?? ''} maxLength={100} placeholder="Courier name" /></label>
            <label>Tracking number<input name="trackingNumber" defaultValue={order.trackingNumber ?? ''} maxLength={100} placeholder="Tracking / AWB number" /></label>
            <label>Tracking link (HTTPS)<input name="trackingUrl" type="url" defaultValue={order.trackingUrl ?? ''} maxLength={500} placeholder="https://courier.example/track" /></label>
            <button className="button button-secondary" type="submit" disabled={!!busy}>{busy === order.id ? 'Saving…' : 'Save shipping details'}</button>
          </form>
        </section>
      })}
    </div>}
  </main>
}
