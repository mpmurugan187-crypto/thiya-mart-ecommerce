import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { formatPrice } from '@/data/products'
import { getAdmin, getAdminCommissions, getAdminPayouts, markSellerPayoutPaid } from '@/lib/store.functions'

export const Route = createFileRoute('/admin/commissions')({
  head: () => ({ meta: [{ title: 'Seller commissions | THIYA MART' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const admin = await getAdmin()
    if (!admin.store) return { access: admin.access, entries: [] as Awaited<ReturnType<typeof getAdminCommissions>>, payouts: [] as Awaited<ReturnType<typeof getAdminPayouts>> }
    const [entries, payouts] = await Promise.all([getAdminCommissions(), getAdminPayouts()])
    return { access: admin.access, entries, payouts }
  },
  component: AdminCommissionsPage,
})

function AdminCommissionsPage() {
  const { access, entries, payouts } = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  async function markPaid(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const reference = String(new FormData(event.currentTarget).get('paymentReference') ?? '').trim()
    setBusy(id); setError('')
    try { await markSellerPayoutPaid({ data: { id, paymentReference: reference } }); await router.invalidate() }
    catch { setError('Could not mark payout paid. Check the request status and transaction reference.') }
    finally { setBusy('') }
  }
  if (access !== 'owner' && access !== 'admin') return <main className="container inner-page"><section className="panel"><h1>Admin sign-in required</h1><Link className="button button-primary" to="/admin">Open admin sign-in</Link></section></main>
  const totalCommission = entries.reduce((sum, entry) => sum + entry.commissionAmount, 0)
  const totalSellerPayable = entries.reduce((sum, entry) => sum + entry.sellerAmount, 0)
  return <main className="container inner-page">
    <Link to="/admin" className="text-link back-link">← Back to admin</Link>
    <div className="page-heading"><div><h1>Seller commissions</h1><p>5% commission is recorded only after an order is delivered and payment is confirmed.</p></div><strong>{entries.length} entries</strong></div>
    <section className="panel" style={{ padding: 20, marginBottom: 20 }}>
      <h2>Seller payout requests</h2>
      <p className="field-hint">Transfer the amount to the seller using your bank or UPI app first. Only mark it paid after the transfer succeeds, and enter the bank UTR or transaction reference.</p>
      {error && <p className="error-text" role="alert">{error}</p>}
      {payouts.length ? <div className="field-stack">{payouts.map(payout => <article className="panel" key={payout.id} style={{ padding: 16 }}>
        <h3>{payout.sellerName}</h3><p>{payout.sellerEmail} · {payout.sellerPhone}</p>
        <p><strong>Amount: {formatPrice(payout.amount)}</strong> · {payout.status}</p>
        <p><small>Requested: {new Date(payout.requestedAt).toLocaleString()}</small></p>
        {payout.status === 'requested' ? <form className="field-stack" onSubmit={event => void markPaid(event, payout.id)}>
          <label>Bank UTR / transaction reference<input name="paymentReference" minLength={3} maxLength={100} required /></label>
          <button className="button button-primary" type="submit" disabled={!!busy}>{busy === payout.id ? 'Saving…' : 'Confirm transfer completed'}</button>
        </form> : <p>Payment reference: {payout.paymentReference || '—'} · Paid: {payout.paidAt ? new Date(payout.paidAt).toLocaleString() : '—'}</p>}
      </article>)}</div> : <p>No seller payout requests yet.</p>}
    </section>
    <section className="panel" style={{ padding: 20, marginBottom: 20 }}>
      <p><strong>Recorded THIYA MART commission:</strong> {formatPrice(totalCommission)}</p>
      <p><strong>Seller payable balance:</strong> {formatPrice(totalSellerPayable)}</p>
      <p className="field-hint">These are accounting records only. No seller payout or bank transfer is made automatically.</p>
    </section>
    {entries.length ? <div className="field-stack">{entries.map(entry => <section className="panel" key={entry.id} style={{ padding: 18 }}>
      <h2>{entry.orderReference}</h2><p><strong>Seller:</strong> {entry.sellerName}</p>
      <p>Sale value: {formatPrice(entry.grossAmount)}</p>
      <p>THIYA MART 5% commission: {formatPrice(entry.commissionAmount)}</p>
      <p>Commission tax (staging-only preview, pending CA review): {formatPrice(entry.commissionTaxAmount)}</p>
      <p>Seller bears GST below ₹1,00,000 monthly commission: {formatPrice(entry.commissionTaxAmount - entry.platformBorneCommissionTaxAmount)}</p>
      <p>THIYA MART bears GST at/above ₹1,00,000 monthly commission: {formatPrice(entry.platformBorneCommissionTaxAmount)}</p>
      <p><strong>Seller deductions: {formatPrice(entry.commissionAmount + entry.commissionTaxAmount - entry.platformBorneCommissionTaxAmount)}</strong></p>
      <p><strong>Seller payable: {formatPrice(entry.sellerAmount)}</strong></p>
      <p><small>Recorded: {new Date(entry.createdAt).toLocaleString()} · {entry.status}</small></p>
    </section>)}</div> : <section className="panel"><p>No completed, paid seller sales have generated commission records yet.</p></section>}
  </main>
}
