import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { getAdmin, getCustomerComplaints, updateComplaintStatus } from '@/lib/store.functions'

export const Route = createFileRoute('/admin/complaints')({
  head: () => ({ meta: [{ title: 'Customer complaints | THIYA MART' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const admin = await getAdmin()
    if (!admin.store) return { access: admin.access, complaints: [] as Awaited<ReturnType<typeof getCustomerComplaints>> }
    return { access: admin.access, complaints: await getCustomerComplaints() }
  },
  component: AdminComplaintsPage,
})
function AdminComplaintsPage() {
  const { access, complaints } = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  if (access !== 'owner' && access !== 'admin') return <main className="container inner-page"><section className="panel"><h1>Admin sign-in required</h1><Link className="button button-primary" to="/admin">Open admin sign-in</Link></section></main>
  async function change(id: string, status: 'open' | 'in_progress' | 'resolved' | 'closed') {
    setBusy(id); setError('')
    try { await updateComplaintStatus({ data: { id, status } }); await router.invalidate() }
    catch { setError('Could not update complaint status. Please try again.') }
    finally { setBusy('') }
  }
  return <main className="container inner-page">
    <Link to="/admin" className="text-link back-link">← Back to admin</Link>
    <div className="page-heading"><div><h1>Customer complaints</h1><p>Review customer issues and update their progress.</p></div><span>{complaints.length} complaints</span></div>
    {error && <p className="error-text" role="alert">{error}</p>}
    {complaints.length === 0 ? <section className="panel"><h2>No complaints yet</h2></section> : <div className="field-stack">
      {complaints.map(item => <section className="panel" key={item.id} style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}><h2>{item.subject}</h2><strong>{item.status.replace('_', ' ')}</strong></div>
        <p><strong>Tracking:</strong> {item.reference}</p><p><strong>Customer:</strong> {item.customerName}</p>
        <p><strong>Contact:</strong> <a href={`mailto:${item.email}`}>{item.email}</a> · <a href={`tel:${item.phone}`}>{item.phone}</a></p>
        <p><strong>Order:</strong> {item.orderReference || 'Not provided'}</p><p>{item.message}</p>
        <p><small>Received: {new Date(item.createdAt).toLocaleString()}</small></p>
        <label>Update status<select value={item.status} disabled={busy === item.id || !!busy} onChange={event => void change(item.id, event.currentTarget.value as 'open' | 'in_progress' | 'resolved' | 'closed')}>
          <option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option>
        </select></label>
      </section>)}
    </div>}
  </main>
}
