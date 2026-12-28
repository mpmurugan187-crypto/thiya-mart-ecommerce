import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { getAdmin, getSellerApplications, reviewSellerApplication } from '@/lib/store.functions'

export const Route = createFileRoute('/admin/sellers')({
  head: () => ({ meta: [{ title: 'Seller applications | THIYA MART' }, { name: 'robots', content: 'noindex' }] }),
  loader: async () => {
    const admin = await getAdmin()
    if (!admin.store) return { access: admin.access, applications: [] as Awaited<ReturnType<typeof getSellerApplications>> }
    return { access: admin.access, applications: await getSellerApplications() }
  },
  component: SellerApplicationsPage,
})

function SellerApplicationsPage() {
  const { access, applications } = Route.useLoaderData()
  const router = useRouter()
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function review(id: string, status: 'approved' | 'rejected') {
    const label = status === 'approved' ? 'approve' : 'reject'
    if (!window.confirm(`Are you sure you want to ${label} this seller application?`)) return
    setBusyId(id)
    setError('')
    setNotice('')
    try {
      await reviewSellerApplication({ data: { id, status } })
      await router.invalidate()
      setNotice(`Application updated: ${status}.`)
    } catch {
      setError('Could not update this application. Please try again.')
    } finally {
      setBusyId('')
    }
  }

  if (access !== 'owner' && access !== 'admin') {
    return <main className="container inner-page"><section className="panel"><h1>Admin sign-in required</h1><p>Sign in with your THIYA MART administrator account to review seller applications.</p><Link className="button button-primary" to="/admin">Open admin sign-in</Link></section></main>
  }

  return (
    <main className="container inner-page">
      <Link to="/admin" className="text-link back-link">← Back to admin</Link>
      <div className="page-heading"><div><h1>Seller applications</h1><p>Review new seller requests before enabling marketplace access.</p></div><span>{applications.length} applications</span></div>
      {error && <p className="error-text" role="alert">{error}</p>}
      {notice && <p className="success-text" role="status">{notice}</p>}
      {applications.length === 0 ? <section className="panel"><h2>No applications yet</h2><p>Seller applications will appear here after a business submits the Become a Seller form.</p></section> : (
        <div className="field-stack">
          {applications.map((application) => (
            <section className="panel" key={application.id} style={{ padding: 20 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                <div><h2 style={{ margin: 0 }}>{application.businessName}</h2><p style={{ margin: '6px 0' }}>{application.fullName} · {application.businessType}</p></div>
                <strong style={{ textTransform: 'capitalize' }}>{application.status}</strong>
              </div>
              <p><strong>Reference:</strong> {application.reference}</p>
              <p><strong>Email:</strong> <a href={`mailto:${application.email}`}>{application.email}</a></p>
              <p><strong>Phone:</strong> <a href={`tel:${application.phone}`}>{application.phone}</a></p>
              <p><strong>Address:</strong> {application.address}</p>
              <p><small>Submitted: {new Date(application.createdAt).toLocaleString()}</small></p>
              {application.status === 'pending' && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button className="button button-primary" type="button" disabled={!!busyId} onClick={() => void review(application.id, 'approved')}>{busyId === application.id ? 'Saving…' : 'Approve application'}</button>
                <button className="button button-secondary" type="button" disabled={!!busyId} onClick={() => void review(application.id, 'rejected')}>Reject</button>
              </div>}
            </section>
          ))}
        </div>
      )}
      <p className="field-hint">Approval records the application status only. Seller login, seller dashboard and product permissions are separate development steps and are not enabled yet.</p>
    </main>
  )
}
