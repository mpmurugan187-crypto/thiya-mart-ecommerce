import { Link, createFileRoute } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { getComplaintStatus } from '@/lib/store.functions'

export const Route = createFileRoute('/complaint-status')({
  head: () => ({ meta: [{ title: 'Track complaint | THIYA MART' }] }),
  component: ComplaintStatusPage,
})

function ComplaintStatusPage() {
  const [reference, setReference] = useState('')
  const [result, setResult] = useState<{ reference: string; status: string; createdAt: string } | null>(null)
  const [searched, setSearched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setSearched(false)
    try {
      const found = await getComplaintStatus({ data: reference.trim().toUpperCase() })
      setResult(found)
      setSearched(true)
    } catch {
      setError('Enter a valid THIYA MART complaint reference and try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="container inner-page">
    <Link to="/" className="text-link back-link">← Back to THIYA MART</Link>
    <section className="panel" style={{ maxWidth: 620, margin: '24px auto', padding: 24 }}>
      <p className="hero-kicker">CUSTOMER SUPPORT</p>
      <h1>Track your complaint</h1>
      <p>Enter the tracking reference you received after submitting your complaint.</p>
      <form className="field-stack" onSubmit={lookup}>
        <label>Complaint reference<input value={reference} onChange={event => setReference(event.currentTarget.value)} placeholder="TM-CMP-..." maxLength={80} required /></label>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Check status'}</button>
      </form>
      {searched && (result ? <div className="notice" role="status">
        <h2>Complaint found</h2>
        <p><strong>Reference:</strong> {result.reference}</p>
        <p><strong>Status:</strong> {result.status.replace('_', ' ')}</p>
        <p><strong>Received:</strong> {new Date(result.createdAt).toLocaleString()}</p>
      </div> : <p className="field-hint" role="status">No complaint was found for that reference. Check the number and try again.</p>)}
      <p className="field-hint">This page shows the latest status recorded by the THIYA MART support team. It does not display personal details.</p>
    </section>
  </main>
}
