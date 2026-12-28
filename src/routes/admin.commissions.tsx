import { Link, createFileRoute } from '@tanstack/react-router'
import { formatPrice } from '@/data/products'
import { getAdmin, getAdminCommissions } from '@/lib/store.functions'

export const Route = createFileRoute('/admin/commissions')({
  head: () => ({ meta: [{ title: 'Seller commissions | THIYA MART' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const admin = await getAdmin()
    if (!admin.store) return { access: admin.access, entries: [] as Awaited<ReturnType<typeof getAdminCommissions>> }
    return { access: admin.access, entries: await getAdminCommissions() }
  },
  component: AdminCommissionsPage,
})

function AdminCommissionsPage() {
  const { access, entries } = Route.useLoaderData()
  if (access !== 'owner' && access !== 'admin') return <main className="container inner-page"><section className="panel"><h1>Admin sign-in required</h1><Link className="button button-primary" to="/admin">Open admin sign-in</Link></section></main>
  const totalCommission = entries.reduce((sum, entry) => sum + entry.commissionAmount, 0)
  const totalSellerPayable = entries.reduce((sum, entry) => sum + entry.sellerAmount, 0)
  return <main className="container inner-page">
    <Link to="/admin" className="text-link back-link">← Back to admin</Link>
    <div className="page-heading"><div><h1>Seller commissions</h1><p>5% commission is recorded only after an order is delivered and payment is confirmed.</p></div><strong>{entries.length} entries</strong></div>
    <section className="panel" style={{ padding: 20, marginBottom: 20 }}>
      <p><strong>Recorded THIYA MART commission:</strong> {formatPrice(totalCommission)}</p>
      <p><strong>Seller payable balance:</strong> {formatPrice(totalSellerPayable)}</p>
      <p className="field-hint">These are accounting records only. No seller payout or bank transfer is made automatically.</p>
    </section>
    {entries.length ? <div className="field-stack">{entries.map(entry => <section className="panel" key={entry.id} style={{ padding: 18 }}>
      <h2>{entry.orderReference}</h2><p><strong>Seller:</strong> {entry.sellerName}</p>
      <p>Sale value: {formatPrice(entry.grossAmount)}</p><p>THIYA MART 5%: {formatPrice(entry.commissionAmount)}</p>
      <p><strong>Seller payable: {formatPrice(entry.sellerAmount)}</strong></p>
      <p><small>Recorded: {new Date(entry.createdAt).toLocaleString()} · {entry.status}</small></p>
    </section>)}</div> : <section className="panel"><p>No completed, paid seller sales have generated commission records yet.</p></section>}
  </main>
}
