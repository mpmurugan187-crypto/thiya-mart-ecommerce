import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { acceptInvite, handleAuthCallback, login, logout, requestPasswordRecovery, updateUser } from '@netlify/identity'
import { ArrowLeft, LockKeyhole, LogOut, MessageCircle, Pencil, Plus, ShoppingBasket, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { categories, categoryName, formatPrice, sampleProducts, type Product } from '@/data/products'
import { StoreImage } from '@/components/StoreImage'
import { indianMobile } from '@/lib/phone'
import { getAdmin, removeProduct, saveProduct, saveWhatsAppPhone } from '@/lib/store.functions'

export const Route = createFileRoute('/admin')({
  head: () => ({ meta: [{ title: 'Store Admin | THIYA MART' }, { name: 'robots', content: 'noindex' }] }),
  loader: () => getAdmin(),
  component: AdminPage,
  errorComponent: AdminError,
})

function AdminPage() {
  const { access, store } = Route.useLoaderData()
  const [mode, setMode] = useState<'login' | 'request' | 'reset' | 'invite'>('login')
  const [invite, setInvite] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!window.location.hash) return
    void handleAuthCallback().then((result) => {
      if (result?.type === 'invite' && result.token) {
        setInvite(result.token)
        setMode('invite')
      }
      if (result?.type === 'recovery') setMode('reset')
    }).catch(() => setError('This sign-in link could not be opened. Request a new password link or contact the store owner.'))
  }, [])

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setFeedback('')
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    try {
      if (mode === 'request') {
        await requestPasswordRecovery(email)
        setFeedback('Check your inbox for a password reset link.')
        return
      }
      if (mode === 'invite') await acceptInvite(invite, password)
      if (mode === 'reset') await updateUser({ password })
      if (mode === 'login') await login(email, password)
      window.location.replace('/admin')
    } catch {
      setError(mode === 'login' ? 'Sign-in failed. Check your email and password.' : 'The account request failed. Check your details and try again.')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    try {
      await logout()
      window.location.replace('/admin')
    } catch {
      setError('Sign-out failed. Please try again.')
    }
  }

  function changeMode(next: 'login' | 'request') {
    setMode(next)
    setFeedback('')
    setError('')
  }

  const settingPassword = mode === 'invite' || mode === 'reset'
  return (
    <div className="container inner-page admin-page">
      <Link to="/" className="text-link back-link"><ArrowLeft size={17} /> Back to store</Link>
      {store && !settingPassword ? (
        <AdminDashboard store={store} canSignOut={access === 'admin'} onSignOut={() => void signOut()} error={error} />
      ) : (
        <section className="panel admin-login">
          <span className="empty-icon"><LockKeyhole size={25} /></span>
          <h1>{settingPassword ? 'Set your password' : mode === 'request' ? 'Reset your password' : 'Store admin'}</h1>
          {access === 'denied' && mode === 'login' ? (
            <>
              <p>Your account needs the store admin role.</p>
              {error && <p className="error-text" role="alert">{error}</p>}
              <button type="button" className="button button-secondary" onClick={() => void signOut()}><LogOut size={17} /> Sign out</button>
            </>
          ) : (
            <>
              <p>{settingPassword ? 'Choose a password for your store account.' : mode === 'request' ? 'Enter the email for your store account.' : 'Sign in to manage the THIYA MART catalog.'}</p>
              <form className="field-stack" onSubmit={authenticate}>
                {!settingPassword && <label>Email address<input name="email" type="email" autoComplete="username" required /></label>}
                {mode !== 'request' && <label>Password<input name="password" type="password" minLength={settingPassword ? 8 : undefined} autoComplete={settingPassword ? 'new-password' : 'current-password'} required /></label>}
                {error && <p className="error-text" role="alert">{error}</p>}
                {feedback && <p className="notice" role="status">{feedback}</p>}
                <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Please wait…' : settingPassword ? 'Save password' : mode === 'request' ? 'Send reset link' : 'Sign in'}</button>
                {!settingPassword && <button type="button" className="text-link" onClick={() => changeMode(mode === 'request' ? 'login' : 'request')}>{mode === 'request' ? 'Back to sign in' : 'Forgot password?'}</button>}
              </form>
            </>
          )}
        </section>
      )}
    </div>
  )
}

type AdminStore = { products: Product[]; whatsappPhone: string }

function AdminDashboard({ store, canSignOut, onSignOut, error: signOutError }: {
  store: AdminStore
  canSignOut: boolean
  onSignOut: () => void
  error: string
}) {
  const router = useRouter()
  const [editor, setEditor] = useState<Product | 'new' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [phoneNotice, setPhoneNotice] = useState('')
  const [phoneBusy, setPhoneBusy] = useState(false)

  function openEditor(product: Product | 'new') {
    setError('')
    setNotice('')
    setEditor(product)
    requestAnimationFrame(() => {
      document.getElementById('product-editor')?.scrollIntoView({ block: 'start' })
      document.getElementById('product-name')?.focus({ preventScroll: true })
    })
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const category = categories.find((item) => item.id === fields.get('category'))
    if (!category || !editor) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await saveProduct({ data: {
        id: editor === 'new' ? undefined : editor.id,
        name: String(fields.get('name')),
        category: category.id,
        unit: String(fields.get('unit')),
        price: Math.round(Number(fields.get('price')) * 100),
        image: String(fields.get('image')),
        featured: fields.get('featured') === 'on',
      } })
      await router.invalidate()
      setEditor(null)
      setNotice('Product saved.')
    } catch {
      setError('The product could not be saved. Check your fields and try again.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(product: Product) {
    if (!window.confirm(`Remove ${product.name} from the store?`)) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await removeProduct({ data: product.id })
      if (editor !== 'new' && editor?.id === product.id) setEditor(null)
      await router.invalidate()
      setNotice('Product removed.')
    } catch {
      setError('The product could not be removed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function saveNumber(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = String(new FormData(event.currentTarget).get('number') ?? '')
    const mobile = indianMobile(input)
    setPhoneError('')
    setPhoneNotice('')
    if (!mobile) return setPhoneError('Enter a valid 10-digit Indian WhatsApp number.')
    setPhoneBusy(true)
    try {
      await saveWhatsAppPhone({ data: `91${mobile}` })
      await router.invalidate()
      setPhoneNotice('Store WhatsApp number saved.')
    } catch {
      setPhoneError('The store number could not be saved. Please try again.')
    } finally {
      setPhoneBusy(false)
    }
  }

  const product = editor === 'new' ? undefined : editor
  return (
    <>
      <div className="page-heading admin-heading">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}><Link to="/admin/sellers" className="button button-secondary">Seller applications</Link><Link to="/admin/orders" className="button button-secondary">Marketplace orders</Link><Link to="/admin/complaints" className="button button-secondary">Customer complaints</Link><Link to="/admin/commissions" className="button button-secondary">Seller commissions</Link></div>
        <div><h1>Store admin</h1><p>Manage your products, prices and WhatsApp ordering.</p></div>
        {canSignOut && <button type="button" className="button button-secondary" onClick={onSignOut}><LogOut size={17} /> Sign out</button>}
      </div>
      {signOutError && <p className="error-text" role="alert">{signOutError}</p>}
      <section className="panel admin-settings" aria-labelledby="whatsapp-settings">
        <div className="panel-heading"><MessageCircle size={21} /><h2 id="whatsapp-settings">WhatsApp ordering</h2></div>
        <form className="field-stack" onSubmit={saveNumber}>
          <div className="settings-row">
            <label>Store WhatsApp number<span className="phone-field"><span>+91</span><input name="number" type="tel" inputMode="tel" placeholder="10-digit mobile number" maxLength={18} defaultValue={store.whatsappPhone.slice(2)} required /></span></label>
            <button type="submit" className="button button-primary" disabled={phoneBusy}>{phoneBusy ? 'Saving…' : 'Save number'}</button>
          </div>
          <p className="field-hint">Customers send their cart and delivery details to this number.</p>
          {phoneError && <p className="error-text" role="alert">{phoneError}</p>}
          {phoneNotice && <p className="success-text" role="status">{phoneNotice}</p>}
        </form>
      </section>
      <section className="panel admin-products" aria-labelledby="products-heading">
        <div className="panel-heading"><ShoppingBasket size={22} /><h2 id="products-heading">Products</h2><span>{store.products.length} total</span><button type="button" className="button button-primary" onClick={() => openEditor('new')} disabled={busy}><Plus size={17} /> Add product</button></div>
        {error && <p className="error-text" role="alert">{error}</p>}
        {notice && <p className="success-text" role="status">{notice}</p>}
        {editor && <form key={editor === 'new' ? editor : editor.id} className="field-stack product-editor" id="product-editor" onSubmit={save}>
          <h3>{editor === 'new' ? 'Add product' : 'Edit product'}</h3>
          <div className="field-row">
            <label>Product name<input name="name" id="product-name" defaultValue={product?.name} minLength={2} maxLength={100} required /></label>
            <label>Category<select name="category" defaultValue={product?.category}>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          </div>
          <div className="field-row">
            <label>Pack size<input name="unit" placeholder="e.g. 500 g" defaultValue={product?.unit} maxLength={36} required /></label>
            <label>Price (₹)<input name="price" type="number" inputMode="decimal" min="0.01" max="100000" step="0.01" defaultValue={product ? product.price / 100 : ''} required /></label>
          </div>
          <label>Product image<input name="image" list="store-images" placeholder="Choose a sample image or paste an HTTPS image URL" defaultValue={product?.image} maxLength={600} required /></label>
          <datalist id="store-images">{sampleProducts.map((item) => <option key={item.id} value={item.image}>{item.name}</option>)}</datalist>
          <label className="checkbox-label"><input name="featured" type="checkbox" defaultChecked={product?.featured} /> Feature this product</label>
          <div className="form-actions">
            <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
            <button type="button" className="button button-secondary" disabled={busy} onClick={() => { setEditor(null); setError('') }}>Cancel</button>
          </div>
        </form>}
        {store.products.length ? (
          <ul className="admin-product-list">{store.products.map((item) => (
            <li key={item.id}>
              <div className="cart-image"><StoreImage path={item.image} width={100} alt="" loading="lazy" /></div>
              <div className="line-info"><h3>{item.name}</h3><p>{categoryName(item.category)} · {item.unit}</p></div>
              <strong>{formatPrice(item.price)}</strong>
              <button type="button" className="icon-button" disabled={busy} aria-label={`Edit ${item.name}`} title="Edit product" onClick={() => openEditor(item)}><Pencil size={16} /></button>
              <button type="button" className="icon-button remove-button" disabled={busy} aria-label={`Remove ${item.name}`} title="Remove product" onClick={() => void remove(item)}><Trash2 size={17} /></button>
            </li>
          ))}</ul>
        ) : <p>No products yet. Add one to start your catalog.</p>}
      </section>
    </>
  )
}

function AdminError() {
  return <div className="container inner-page"><div className="empty-panel">
    <h1>Store admin unavailable</h1><p>Please reload the page to try again.</p>
    <a href="/admin" className="button button-secondary">Reload store admin</a>
  </div></div>
}
