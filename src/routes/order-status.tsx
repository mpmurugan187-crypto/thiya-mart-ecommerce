import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { getOrderStatus } from '@/lib/store.functions'

export const Route = createFileRoute('/order-status')({
  head: () => ({ meta: [{ title: 'Track your order | THIYA MART' }] }),
  component: OrderStatusPage,
})

function OrderStatusPage() {
  const [reference, setReference] = useState('')
  const [result, setResult] = useState<Awaited<ReturnType<typeof getOrderStatus>> | undefined>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true); setError(''); setResult(undefined)
    try {
      const order = await getOrderStatus({ data: reference.trim().toUpperCase() })
      setResult(order)
      if (!order) setError('No order found. Check the reference and try again.')
    } catch {
      setError('Enter a valid THIYA MART order reference.')
    } finally { setBusy(false) }
  }
  return <main className="container inner-page">
    <Link to="/" className="text-link back-link">← Back to store</Link>
    <section className="panel admin-login">
      <h1>Track your order</h1>
      <p>Enter the order reference shown after checkout.</p>
      <form className="field-stack" onSubmit={lookup}>
        <label>Order reference<input value={reference} onChange={event => setReference(event.currentTarget.value)} placeholder="TM-ORD-…" minLength={12} maxLength={80} required /></label>
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Check order status'}</button>
      </form>
      {error && <p className="error-text" role="alert">{error}</p>}
      {result && <div className="notice" role="status"><h2>{result.reference}</h2><p><strong>Status:</strong> {result.status.replace('_', ' ')}</p><p><strong>Payment:</strong> {result.paymentMethod === 'cash_on_delivery' ? 'Cash on Delivery' : 'Razorpay Online'} · {result.paymentStatus}</p>{result.shippingCarrier && <p><strong>Courier:</strong> {result.shippingCarrier}</p>}
      {result.trackingNumber && <p><strong>Tracking number:</strong> {result.trackingNumber}</p>}
      {result.trackingUrl && <p><a className="text-link" href={result.trackingUrl} target="_blank" rel="noreferrer">Open courier tracking</a></p>}
      <p><small>Placed: {new Date(result.createdAt).toLocaleString()}</small></p></div>}
    </section>
  </main>
}
