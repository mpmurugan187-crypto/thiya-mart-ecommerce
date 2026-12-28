import { Link, createFileRoute } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { submitCustomerComplaint } from '@/lib/store.functions'

export const Route = createFileRoute('/complaints')({
  head: () => ({ meta: [{ title: 'Customer support and complaints | THIYA MART' }] }),
  component: ComplaintsPage,
})

function ComplaintsPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true)
    setError('')
    try {
      const result = await submitCustomerComplaint({ data: {
        customerName: String(values.get('customerName') ?? ''),
        email: String(values.get('email') ?? ''),
        phone: String(values.get('phone') ?? ''),
        orderReference: String(values.get('orderReference') ?? ''),
        subject: String(values.get('subject') ?? ''),
        message: String(values.get('message') ?? ''),
      } })
      setReference(result.reference)
      form.reset()
    } catch {
      setError('We could not submit your complaint. Please check your details and try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="container inner-page">
    <Link to="/" className="text-link back-link">← Back to THIYA MART</Link>
    <section className="panel" style={{ maxWidth: 700, margin: '24px auto', padding: 24 }}>
      <p className="hero-kicker">CUSTOMER SUPPORT</p>
      <h1>Customer complaints & grievance</h1>
      <p>Send an order issue or service complaint to the THIYA MART support team. Keep the reference number to follow up.</p>
      {reference ? <div className="notice" role="status">
        <h2>Complaint submitted</h2><p>Your complaint has been recorded for support-team review.</p>
        <p><strong>Tracking reference: {reference}</strong></p>
        <p>Save this number. You can check its latest status using the complaint tracking page.</p><Link className="button button-secondary" to="/complaint-status">Track this complaint</Link>
        <button className="button button-secondary" type="button" onClick={() => setReference('')}>Submit another complaint</button>
      </div> : <form className="field-stack" onSubmit={submit}>
        <label>Full name<input name="customerName" autoComplete="name" minLength={2} maxLength={100} required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        <label>Mobile number<input name="phone" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} required placeholder="10-digit Indian mobile" /></label>
        <label>Order / reference number (if available)<input name="orderReference" maxLength={80} /></label>
        <label>Complaint subject<input name="subject" minLength={3} maxLength={120} required /></label>
        <label>Describe the issue<textarea name="message" rows={5} minLength={10} maxLength={2000} required /></label>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit complaint'}</button>
      </form>}
    </section>
  </main>
}
