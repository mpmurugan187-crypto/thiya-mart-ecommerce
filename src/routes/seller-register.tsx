import { Link, createFileRoute } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { submitSellerApplication } from '@/lib/store.functions'

export const Route = createFileRoute('/seller-register')({
  head: () => ({ meta: [{ title: 'Become a seller | THIYA MART' }, { name: 'description', content: 'Apply to sell products on THIYA MART.' }] }),
  component: SellerRegisterPage,
})

function SellerRegisterPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setError('')
    const values = new FormData(form)
    try {
      const result = await submitSellerApplication({ data: {
        fullName: String(values.get('fullName') ?? ''),
        email: String(values.get('email') ?? ''),
        phone: String(values.get('phone') ?? ''),
        businessName: String(values.get('businessName') ?? ''),
        businessType: String(values.get('businessType') ?? 'individual') as 'individual' | 'proprietorship' | 'partnership' | 'company' | 'other',
        address: String(values.get('address') ?? ''),
        acceptedTerms: values.get('acceptedTerms') === 'on',
      } })
      setReference(result.reference)
      form.reset()
    } catch {
      setError('Application could not be submitted. Check your details and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="container inner-page">
      <Link to="/" className="text-link back-link">← Back to THIYA MART</Link>
      <section className="panel" style={{ maxWidth: 680, margin: '24px auto', padding: 24 }}>
        <p className="hero-kicker">THIYA MART PARTNER PROGRAM</p>
        <h1>Become a seller</h1>
        <p>Share your business details. Our marketplace team will review your application before seller access is enabled.</p>
        {reference ? (
          <div className="notice" role="status">
            <h2>Application received</h2>
            <p>Your application is saved as pending review.</p>
            <p><strong>Reference number: {reference}</strong></p>
            <p>Keep this number to follow up with THIYA MART support.</p>
            <button className="button button-secondary" type="button" onClick={() => setReference('')}>Submit another application</button>
          </div>
        ) : (
          <form className="field-stack" onSubmit={submit}>
            <label>Full name<input name="fullName" autoComplete="name" minLength={2} maxLength={100} required /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            <label>Mobile number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit Indian mobile number" pattern="[6-9][0-9]{9}" maxLength={10} required /></label>
            <label>Business / store name<input name="businessName" minLength={2} maxLength={120} required /></label>
            <label>Business type
              <select name="businessType" defaultValue="individual">
                <option value="individual">Individual</option>
                <option value="proprietorship">Proprietorship</option>
                <option value="partnership">Partnership</option>
                <option value="company">Company / LLP</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label>Business address<textarea name="address" minLength={10} maxLength={500} rows={4} required /></label>
            <section className="panel" aria-labelledby="seller-terms-heading" style={{ padding: 16 }}>
              <h2 id="seller-terms-heading">Seller terms &amp; conditions</h2>
              <ul>
                <li>THIYA MART deducts a 5% marketplace commission from each completed sale.</li>
                <li>Under the proposed platform policy, when a seller's cumulative THIYA MART commission for a calendar month is below ₹1,00,000, the seller bears the configured commission tax. When the monthly commission reaches ₹1,00,000 or more, THIYA MART bears the commission tax for subsequent completed sales in that month. The configured 18% rate and this cost-allocation policy are provisional and require review by a qualified Indian GST professional. THIYA MART remains responsible for its own statutory tax compliance and invoicing obligations.</li>
                <li>The seller is responsible for product packing, shipping and courier charges.</li>
                <li>The seller is responsible for applicable payment-processing charges and return/refund-related costs, subject to applicable law and the marketplace's published policies. Any deduction from settlement must be shown transparently.</li>
                <li>THIYA MART does not undertake to pay these seller-side operating costs.</li>
                <li>Any future change to these terms will be notified to sellers before it takes effect.</li>
              </ul>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <input name="acceptedTerms" type="checkbox" required style={{ width: 18, minWidth: 18, marginTop: 3 }} />
                <span>I have read and agree to the THIYA MART Seller Terms &amp; Conditions, including the 5% commission and seller-responsible costs.</span>
              </label>
            </section>
            {error && <p className="error-text" role="alert">{error}</p>}
            <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit seller application'}</button>
            <p className="field-hint">Submitting this form does not automatically approve a seller account. THIYA MART must review the application.</p>
          </form>
        )}
      </section>
    </main>
  )
}
