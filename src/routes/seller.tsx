import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { login, logout } from '@netlify/identity'
import { useState, type FormEvent } from 'react'
import { categories, formatPrice } from '@/data/products'
import { getSellerDashboard, getSellerOrders, getSellerPayoutData, requestSellerPayout, removeSellerProduct, saveSellerProduct, updateSellerOrderStatus } from '@/lib/store.functions'

export const Route = createFileRoute('/seller')({
  head: () => ({ meta: [{ title: 'Seller dashboard | THIYA MART' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const dashboard = await getSellerDashboard()
    const orders = dashboard.access === 'seller' ? await getSellerOrders() : []
    const payouts = dashboard.access === 'seller' ? await getSellerPayoutData() : null
    return { ...dashboard, orders, payouts }
  },
  component: SellerDashboardPage,
})

function SellerDashboardPage() {
  const data = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [updatingOrder, setUpdatingOrder] = useState('')

  async function requestPayout() {
    setBusy(true); setError(''); setNotice('')
    try {
      const result = await requestSellerPayout()
      await router.invalidate()
      setNotice(`Payout request submitted for ${formatPrice(result.amount)}. The marketplace team will process it manually.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your payout request.')
    } finally { setBusy(false) }
  }

  async function updateOrder(orderId: string, status: string) {
    setUpdatingOrder(orderId); setError('')
    try {
      await updateSellerOrderStatus({ data: { orderId, status: status as 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' } })
      await router.invalidate()
      setNotice('Your order fulfilment status was updated.')
    } catch {
      setError('Could not update this order status.')
    } finally { setUpdatingOrder('') }
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setBusy(true); setError('')
    try {
      await login(String(values.get('email') ?? '').trim(), String(values.get('password') ?? ''))
      await router.invalidate()
    } catch {
      setError('Sign-in failed. Use the seller account created for your approved application.')
    } finally { setBusy(false) }
  }

  async function signOut() {
    setBusy(true)
    try { await logout(); await router.invalidate() }
    catch { setError('Could not sign out. Please try again.') }
    finally { setBusy(false) }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true); setError(''); setNotice('')
    try {
      await saveSellerProduct({ data: {
        id: editing ?? undefined,
        name: String(values.get('name') ?? ''),
        category: String(values.get('category') ?? categories[0].id) as typeof categories[number]['id'],
        unit: String(values.get('unit') ?? ''),
        price: Math.round(Number(values.get('price')) * 100),
        image: String(values.get('image') ?? ''),
        featured: false,
      } })
      await router.invalidate()
      setEditing(null)
      setNotice('Your product has been saved and is now in the THIYA MART catalogue.')
      form.reset()
    } catch {
      setError('Product could not be saved. Check the details and image URL.')
    } finally { setBusy(false) }
  }

  async function remove(id: string) {
    if (!window.confirm('Remove this product from your seller catalogue?')) return
    setBusy(true); setError('')
    try { await removeSellerProduct({ data: id }); await router.invalidate(); setNotice('Product removed.') }
    catch { setError('Could not remove this product.') }
    finally { setBusy(false) }
  }

  if (data.access === 'guest') return <main className="container inner-page">
    <Link to="/" className="text-link back-link">← Back to THIYA MART</Link>
    <section className="panel" style={{ maxWidth: 520, margin: '24px auto', padding: 24 }}>
      <p className="hero-kicker">SELLER PORTAL</p><h1>Seller sign in</h1>
      <p>Sign in with the account associated with your approved seller application.</p>
      <form className="field-stack" onSubmit={signIn}>
        <label>Email address<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="field-hint">Seller accounts are not created automatically yet. THIYA MART support must create the seller's Netlify Identity account after approving the application.</p>
      <Link to="/seller-register" className="text-link">Apply to become a seller</Link>
    </section>
  </main>

  if (data.access !== 'seller' || !data.application) return <main className="container inner-page">
    <Link to="/" className="text-link back-link">← Back to THIYA MART</Link>
    <section className="panel" style={{ maxWidth: 620, margin: '24px auto', padding: 24 }}>
      <h1>Seller application pending</h1>
      <p>Your signed-in email does not have an approved seller application. Please wait for the marketplace team to review it or contact support.</p>
      {data.application && <p><strong>Application reference:</strong> {data.application.reference}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
      <button className="button button-secondary" type="button" disabled={busy} onClick={() => void signOut()}>Sign out</button>
    </section>
  </main>

  return <main className="container inner-page">
    <div className="page-heading">
      <div><p className="hero-kicker">SELLER PORTAL</p><h1>{data.application.businessName}</h1><p>Manage only the products owned by your approved seller account.</p></div>
      <button className="button button-secondary" type="button" onClick={() => void signOut()} disabled={busy}>Sign out</button>
    </div>
    {error && <p className="error-text" role="alert">{error}</p>}
    {notice && <p className="success-text" role="status">{notice}</p>}
    {data.payouts && <section className="panel" style={{ padding: 20, marginBottom: 24 }}>
      <h2>My earnings & payouts</h2>
      <p><strong>Available for payout:</strong> {formatPrice(data.payouts.availableAmount)}</p>
      <p className="field-hint">Your available balance includes completed, paid orders after the recorded THIYA MART commission and any recorded deductions. The proposed commission-tax rule is a staging-only preview. Payouts are processed manually by the marketplace team.</p>
      <button className="button button-primary" type="button" disabled={busy || data.payouts.availableAmount <= 0} onClick={() => void requestPayout()}>{busy ? 'Please wait…' : 'Request payout'}</button>
      <h3 style={{ marginTop: 20 }}>Sales & commission deductions</h3>
      {data.payouts.entries.length ? <div className="field-stack">{data.payouts.entries.map(entry => <article className="panel" key={entry.id} style={{ padding: 14 }}>
        <p>Sale value: {formatPrice(entry.grossAmount)}</p>
        <p>THIYA MART 5% commission: {formatPrice(entry.commissionAmount)}</p>
        <p>GST you bear (when your monthly commission is below ₹1,00,000): {formatPrice(entry.commissionTaxAmount - entry.platformBorneCommissionTaxAmount)}</p>
        <p>GST THIYA MART bears (when monthly commission is ₹1,00,000 or more): {formatPrice(entry.platformBorneCommissionTaxAmount)}</p>
        <p><strong>Your amount: {formatPrice(entry.sellerAmount)}</strong> · {entry.status}</p>
      </article>)}</div> : <p>No completed sales yet.</p>}
      <h3 style={{ marginTop: 20 }}>Payout history</h3>
      {data.payouts.payouts.length ? <div className="field-stack">{data.payouts.payouts.map(payout => <article className="panel" key={payout.id} style={{ padding: 14 }}>
        <strong>{formatPrice(payout.amount)}</strong><p>Status: {payout.status}</p>
        <p><small>Requested: {new Date(payout.requestedAt).toLocaleString()}</small></p>
        {payout.paymentReference && <p>Payment reference: {payout.paymentReference}</p>}
        {payout.paidAt && <p><small>Paid: {new Date(payout.paidAt).toLocaleString()}</small></p>}
      </article>)}</div> : <p>No payout requests yet.</p>}
    </section>}
    <section className="field-stack" aria-labelledby="seller-orders-heading" style={{ marginBottom: 28 }}>
      <div className="page-heading"><div><h2 id="seller-orders-heading">Orders containing your products</h2><p>Only order items sold by your business are shown here.</p></div><strong>{data.orders.length} orders</strong></div>
      {data.orders.length ? data.orders.map(order => <article className="panel" key={order.id} style={{ padding: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <h3>{order.reference}</h3><strong>{formatPrice(order.subtotal)}</strong>
        </div>
        <p><strong>Your fulfilment:</strong> {order.status.replaceAll('_', ' ')} · <strong>Marketplace:</strong> {order.marketplaceStatus}</p><p><small>{new Date(order.createdAt).toLocaleString()}</small></p><label>Update your fulfilment status<select value={order.status === 'awaiting_seller' ? 'confirmed' : order.status} disabled={updatingOrder === order.id || !!updatingOrder} onChange={event => void updateOrder(order.id, event.currentTarget.value)}><option value="confirmed">Confirmed</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></label>
        <ul>{order.items.map((item, index) => <li key={item.productId + '-' + index}>{item.name} ({item.unit}) × {item.quantity} · {formatPrice(item.unitPrice * item.quantity)}</li>)}</ul>
        <p><strong>Delivery:</strong> {order.customerName} · <a href={`tel:${order.phone}`}>{order.phone}</a></p>
        <p>{order.address}, {order.city}, Tamil Nadu {order.pincode}</p>
      </article>) : <section className="panel"><p>No orders containing your products yet.</p></section>}
    </section>
    <section className="panel" style={{ padding: 20, marginBottom: 24 }}>
      <h2>{editing ? 'Edit product' : 'Add a product'}</h2>
      <form className="field-stack" data-product-form onSubmit={save}>
        <label>Product name<input name="name" minLength={2} maxLength={100} required /></label>
        <label>Category<select name="category" defaultValue={categories[0].id}>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label>Pack size / unit<input name="unit" placeholder="e.g. 500 g, 1 piece" maxLength={36} required /></label>
        <label>Price (₹)<input name="price" type="number" inputMode="decimal" min="0.01" max="100000" step="0.01" required /></label>
        <label>Product image URL (HTTPS)<input name="image" type="url" placeholder="https://..." maxLength={600} required /></label>
        <div className="form-actions">
          <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add product'}</button>
          {editing && <button className="button button-secondary" type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel edit</button>}
        </div>
      </form>
      <p className="field-hint">Seller-added products are visible in the public catalogue. Featured placement is controlled by THIYA MART admin.</p>
    </section>
    <div className="page-heading"><div><h2>Your products</h2><p>{data.products.length} products</p></div></div>
    {data.products.length ? <div className="field-stack">{data.products.map(product => <section className="panel" key={product.id} style={{ padding: 16, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
      <div><h3>{product.name}</h3><p>{product.category} · {product.unit} · {formatPrice(product.price)}</p></div>
      <div className="form-actions">
        <button className="button button-secondary" type="button" disabled={busy} onClick={() => {
          const form = document.querySelector<HTMLFormElement>('form[data-product-form]')
          if (!form) return
          ;(form.elements.namedItem('name') as HTMLInputElement).value = product.name
          ;(form.elements.namedItem('category') as HTMLSelectElement).value = product.category
          ;(form.elements.namedItem('unit') as HTMLInputElement).value = product.unit
          ;(form.elements.namedItem('price') as HTMLInputElement).value = String(product.price / 100)
          ;(form.elements.namedItem('image') as HTMLInputElement).value = product.image
          setEditing(product.id)
          form.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }}>Edit</button>
        <button className="button button-secondary" type="button" disabled={busy} onClick={() => void remove(product.id)}>Remove</button>
      </div>
    </section>)}</div> : <section className="panel"><p>You have not added any products yet.</p></section>}
  </main>
}
