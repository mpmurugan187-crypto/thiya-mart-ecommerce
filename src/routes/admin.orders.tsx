import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { formatPrice } from '@/data/products'
import { getAdmin, getAdminOrders, updateOrderStatus } from '@/lib/store.functions'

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
          <p><strong>Payment:</strong> Cash on Delivery · {order.paymentStatus}</p>
          <p><small>Placed: {new Date(order.createdAt).toLocaleString()}</small></p>
          <label>Order status<select value={order.status} disabled={busy === order.id || !!busy} onChange={event => void change(order.id, event.currentTarget.value as OrderStatus)}>
            <option value="placed">Placed</option><option value="confirmed">Confirmed</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option>
          </select></label>
        </section>
      })}
    </div>}
  </main>
}
