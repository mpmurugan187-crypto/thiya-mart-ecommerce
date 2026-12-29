import { Link, createFileRoute } from '@tanstack/react-router'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { useEffect, useState, type FormEvent } from 'react'
import { formatPrice } from '@/data/products'
import { getCustomerAccountOrders } from '@/lib/store.functions'

export const Route = createFileRoute('/account')({
  head: () => ({ meta: [{ title: 'My Account | THIYA MART' }, { name: 'robots', content: 'noindex' }] }),
  loader: () => getCustomerAccountOrders(),
  component: CustomerAccountPage,
})

type AccountMode = 'login' | 'signup' | 'recovery' | 'reset'

function CustomerAccountPage() {
  const data = Route.useLoaderData()
  const [mode, setMode] = useState<AccountMode>('login')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    let unsubscribe = () => {}
    try {
      const supabase = createSupabaseBrowserClient()
      supabase.auth.getSession().then((result: { data: { session: Session | null } }) => {
        if (active && result.data.session) window.location.replace('/account')
      })
      const { data } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
        if (!active) return
        if (event === 'PASSWORD_RECOVERY') {
          setMode('reset')
          setNotice('Choose a new password for your account.')
        } else if (event === 'SIGNED_IN' && session) {
          window.location.replace('/account')
        }
      })
      unsubscribe = () => data.subscription.unsubscribe()
      const params = new URLSearchParams(window.location.search)
      if (params.has('error')) setError('This account link could not be opened. Please request a new link.')
    } catch {
      setError('Supabase login is not configured yet. Please try again later.')
    }
    return () => { active = false; unsubscribe() }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const email = String(values.get('email') ?? '').trim().toLowerCase()
    const password = String(values.get('password') ?? '')
    const name = String(values.get('name') ?? '').trim()
    setBusy(true); setError(''); setNotice('')
    try {
      if (mode === 'signup') {
        const supabase = createSupabaseBrowserClient()
        const result = await supabase.auth.signUp({
          email, password, options: {
            data: { full_name: name },
            emailRedirectTo: window.location.origin + '/account',
          },
        })
        if (result.error) throw result.error
        setMode('login')
        setNotice('Account created. Check your email for the confirmation link, then sign in.')
      } else if (mode === 'login') {
        const supabase = createSupabaseBrowserClient()
        const result = await supabase.auth.signInWithPassword({ email, password })
        if (result.error) throw result.error
        window.location.replace('/account')
      } else if (mode === 'recovery') {
        const supabase = createSupabaseBrowserClient()
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/account',
        })
        if (result.error) throw result.error
        setNotice('Password reset link sent. Check your email.')
      } else if (mode === 'reset') {
        const supabase = createSupabaseBrowserClient()
        const result = await supabase.auth.updateUser({ password })
        if (result.error) throw result.error
        setMode('login')
        setNotice('Password updated. Please sign in.')
      }
    } catch {
      setError(mode === 'login' ? 'Sign-in failed. Check your email and password.' : mode === 'signup' ? 'Could not create the account. The email may already be registered or registration may be disabled.' : 'This request could not be completed. Please try again.')
    } finally { setBusy(false) }
  }

  async function signOut() {
    setBusy(true)
    try {
      const supabase = createSupabaseBrowserClient()
      const result = await supabase.auth.signOut()
      if (result.error) throw result.error
      window.location.replace('/account')
    }
    catch { setError('Could not sign out. Please try again.') }
    finally { setBusy(false) }
  }

  if (data.access === 'guest') return <main className="container inner-page">
    <Link to="/" className="text-link back-link">← Back to THIYA MART</Link>
    <section className="panel" style={{ maxWidth: 520, margin: '24px auto', padding: 24 }}>
      <p className="hero-kicker">CUSTOMER ACCOUNT</p>
      <h1>{mode === 'signup' ? 'Create your account' : mode === 'recovery' ? 'Reset password' : mode === 'reset' ? 'Choose a new password' : 'Customer sign in'}</h1>
      <p>Sign in to see orders placed while you are logged in, or create a free account.</p>
      <form className="field-stack" onSubmit={submit}>
        {mode === 'signup' && <label>Full name<input name="name" minLength={2} maxLength={100} required /></label>}
        {mode !== 'reset' && <label>Email address<input name="email" type="email" autoComplete="email" required /></label>}
        {mode !== 'recovery' && <label>Password<input name="password" type="password" minLength={8} autoComplete={mode === 'signup' || mode === 'reset' ? 'new-password' : 'current-password'} required /></label>}
        {error && <p className="error-text" role="alert">{error}</p>}
        {notice && <p className="success-text" role="status">{notice}</p>}
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'recovery' ? 'Send reset link' : mode === 'reset' ? 'Save new password' : 'Sign in'}</button>
      </form>
      {mode !== 'reset' && <div className="form-actions" style={{ marginTop: 16 }}>
        <button className="text-link" type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); setNotice('') }}>{mode === 'signup' ? 'Already have an account? Sign in' : 'Create a new account'}</button>
        {mode !== 'signup' && <button className="text-link" type="button" onClick={() => { setMode(mode === 'recovery' ? 'login' : 'recovery'); setError(''); setNotice('') }}>{mode === 'recovery' ? 'Back to sign in' : 'Forgot password?'}</button>}
      </div>}
    </section>
  </main>

  return <main className="container inner-page">
    <div className="page-heading"><div><p className="hero-kicker">CUSTOMER ACCOUNT</p><h1>My orders</h1><p>Signed in as {data.email}</p></div><button className="button button-secondary" type="button" onClick={() => void signOut()} disabled={busy}>Sign out</button></div>
    {error && <p className="error-text" role="alert">{error}</p>}
    {data.orders.length === 0 ? <section className="panel"><h2>No account orders yet</h2><p>Orders you place while signed in will appear here. Older guest orders are not linked to this account.</p><Link to="/" hash="shop" className="button button-primary">Start shopping</Link></section> : <div className="field-stack">
      {data.orders.map(order => {
        let lines: Array<{ name: string; unit: string; unitPrice: number; quantity: number }> = []
        try { lines = JSON.parse(order.items) as typeof lines } catch { /* invalid historical snapshot */ }
        return <section className="panel" key={order.id} style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><h2>{order.reference}</h2><strong>{formatPrice(order.subtotal)}</strong></div>
          <p><strong>Status:</strong> {order.status} · <strong>Payment:</strong> {order.paymentMethod === 'cash_on_delivery' ? 'Cash on Delivery' : 'Razorpay Online'} ({order.paymentStatus})</p>
          <ul>{lines.map((line, index) => <li key={index}>{line.name} ({line.unit}) × {line.quantity} — {formatPrice(line.unitPrice * line.quantity)}</li>)}</ul>
          <p><strong>Delivery:</strong> {order.address}, {order.city}, Tamil Nadu {order.pincode}</p>
          <p><small>{new Date(order.createdAt).toLocaleString()}</small></p>
          <Link to="/order-status" className="text-link">Track order</Link>
        </section>
      })}
    </div>}
  </main>
}
