import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, MapPin, MessageCircle, ShoppingBag, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { formatPrice } from '@/data/products'
import { Quantity } from '@/components/ProductCard'
import { StoreImage } from '@/components/StoreImage'
import { useCart } from '@/lib/cart'
import { indianMobile } from '@/lib/phone'
import { createRazorpayOrder, getStore, placeCashOnDeliveryOrder, verifyRazorpayPayment } from '@/lib/store.functions'


type RazorpayResult = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }
type RazorpayOptions = {
  key: string; amount: number; currency: string; name: string; description: string;
  order_id: string; prefill: { name: string; contact: string };
  theme: { color: string }; handler: (response: RazorpayResult) => void | Promise<void>;
  modal: { ondismiss: () => void }
}
type RazorpayInstance = { open: () => void }
type RazorpayWindow = Window & { Razorpay?: new (options: RazorpayOptions) => RazorpayInstance }

async function loadRazorpayCheckout() {
  if ((window as RazorpayWindow).Razorpay) return
  await new Promise<void>((resolve, reject) => {
    const existing = document.getElementById('razorpay-checkout-script') as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Razorpay checkout could not load.')), { once: true })
      if ((window as RazorpayWindow).Razorpay) resolve()
      return
    }
    const script = document.createElement('script')
    script.id = 'razorpay-checkout-script'
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => { script.remove(); reject(new Error('Razorpay checkout could not load.')) }
    document.body.appendChild(script)
  })
  if (!(window as RazorpayWindow).Razorpay) throw new Error('Razorpay checkout is unavailable.')
}

export const Route = createFileRoute('/cart')({
  head: () => ({ meta: [{ title: 'Shopping Cart | THIYA MART' }] }),
  loader: () => getStore(),
  component: CartPage,
})

function CartPage() {
  const { products, whatsappPhone, available, onlinePaymentMode } = Route.useLoaderData()
  const { ready, quantities, remove, clear } = useCart()
  const [error, setError] = useState('')
  const [completedOrder, setCompletedOrder] = useState<{ reference: string; method: 'cod' | 'test' | 'live' } | null>(null)
  const [placing, setPlacing] = useState(false)
  const lines = products.filter((product) => quantities[product.id]).map((product) => ({
    product,
    quantity: quantities[product.id],
    amount: product.price * quantities[product.id],
  }))
  const missing = available ? Object.keys(quantities).filter((id) => !products.some((product) => product.id === id)) : []
  const total = lines.reduce((sum, line) => sum + line.amount, 0)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)

  async function payOnline() {
    if (placing || onlinePaymentMode === 'disabled') return
    const form = document.getElementById('delivery-form') as HTMLFormElement | null
    if (!form || !form.reportValidity() || !lines.length || missing.length) return
    const data = new FormData(form)
    const mobile = indianMobile(String(data.get('mobile') ?? ''))
    if (!mobile) return setError('Enter a valid 10-digit Indian mobile number.')
    setError('')
    setPlacing(true)
    try {
      await loadRazorpayCheckout()
      const paymentOrder = await createRazorpayOrder({ data: {
        customerName: String(data.get('name') ?? '').trim(),
        phone: mobile,
        address: String(data.get('address') ?? '').trim(),
        city: String(data.get('city') ?? '').trim(),
        pincode: String(data.get('pincode') ?? '').trim(),
        items: lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      } })
      const Razorpay = (window as RazorpayWindow).Razorpay
      if (!Razorpay) throw new Error('Razorpay checkout is unavailable.')
      const checkout = new Razorpay({
        key: paymentOrder.keyId,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: 'THIYA MART',
        description: 'Marketplace order payment',
        order_id: paymentOrder.razorpayOrderId,
        prefill: { name: paymentOrder.customerName, contact: `+91${paymentOrder.phone}` },
        theme: { color: '#236b50' },
        handler: async (response) => {
          try {
            await verifyRazorpayPayment({ data: {
              reference: paymentOrder.reference,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            } })
            setCompletedOrder({ reference: paymentOrder.reference, method: paymentOrder.mode })
            clear()
          } catch {
            setError('Payment was returned but could not be confirmed. Do not pay again yet. Contact THIYA MART with reference ' + paymentOrder.reference + '.')
          } finally {
            setPlacing(false)
          }
        },
        modal: { ondismiss: () => setPlacing(false) },
      })
      checkout.open()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Online payment could not be started. Please choose Cash on Delivery.')
      setPlacing(false)
    }
  }

  async function placeCodOrder() {
    if (placing) return
    const form = document.getElementById('delivery-form') as HTMLFormElement | null
    if (!form || !form.reportValidity() || !lines.length || missing.length) return
    const data = new FormData(form)
    const mobile = indianMobile(String(data.get('mobile') ?? ''))
    if (!mobile) return setError('Enter a valid 10-digit Indian mobile number.')
    setError('')
    setPlacing(true)
    try {
      const result = await placeCashOnDeliveryOrder({ data: {
        customerName: String(data.get('name') ?? '').trim(),
        phone: mobile,
        address: String(data.get('address') ?? '').trim(),
        city: String(data.get('city') ?? '').trim(),
        pincode: String(data.get('pincode') ?? '').trim(),
        items: lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      } })
      setCompletedOrder({ reference: result.reference, method: 'cod' })
      clear()
    } catch {
      setError('Order could not be placed. Please check your details and try again.')
    } finally {
      setPlacing(false)
    }
  }

  function order(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (placing || !available || !whatsappPhone || !lines.length || missing.length) return

    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const mobile = indianMobile(String(data.get('mobile') ?? ''))
    const address = String(data.get('address') ?? '').trim()
    const city = String(data.get('city') ?? '').trim()
    const pincode = String(data.get('pincode') ?? '').trim()
    if (!mobile) return setError('Enter a valid 10-digit Indian mobile number.')
    if (name.length < 2 || address.length < 5 || city.length < 2 || !/^[1-9]\d{5}$/.test(pincode)) {
      return setError('Enter your name, full delivery address, town and six-digit PIN code.')
    }

    const text = [
      'Hello THIYA MART! I would like to place an order.',
      '',
      ...lines.map(({ product, quantity, amount }) => `• ${product.name} (${product.unit}) × ${quantity} — ${formatPrice(amount)}`),
      '',
      `Items subtotal: ${formatPrice(total)}`,
      `Name: ${name}`,
      `Mobile: +91 ${mobile}`,
      `Delivery address: ${address}, ${city}, Tamil Nadu ${pincode}`,
      '',
      'Please confirm availability, delivery charges and the final total.',
    ].join('\n')
    window.location.assign(`https://wa.me/${whatsappPhone}?text=${encodeURIComponent(text)}`)
  }

  return (
    <div className="container inner-page">
      <Link to="/" hash="shop" className="text-link back-link"><ArrowLeft size={17} /> Continue shopping</Link>
      <div className="page-heading"><h1>Shopping cart</h1><p>Review your basket and add your delivery details.</p></div>
      {completedOrder && <div className="notice" role="status"><h2>{completedOrder.method === 'test' ? 'Test payment confirmed' : 'Order placed successfully!'}</h2><p>Your order reference: <strong>{completedOrder.reference}</strong></p><p>{completedOrder.method === 'cod' ? 'Payment: Cash on Delivery.' : completedOrder.method === 'test' ? 'Razorpay Test Mode — no real payment or delivery.' : 'Payment: Razorpay online payment confirmed.'} Keep this reference to contact THIYA MART.</p><Link to="/order-status" className="text-link">Track this order</Link></div>}
      {!ready ? <div className="empty-panel" aria-busy="true"><p>Loading your cart…</p></div> : (
        <>
          {!available && <p className="notice" role="status">The live catalog is temporarily unavailable. Please try again before ordering.</p>}
          {missing.length > 0 && <div className="notice missing-items" role="status"><span>Some items are no longer available.</span><button type="button" className="text-link" onClick={() => missing.forEach(remove)}>Remove unavailable items</button></div>}
          {lines.length === 0 ? (
            <div className="empty-panel">
              <span className="empty-icon"><ShoppingBag size={29} /></span>
              <h2>Your cart is empty</h2>
              <p>Shop for your everyday favourites and add them to your cart.</p>
              <Link to="/" hash="shop" className="button button-primary">Shop groceries</Link>
            </div>
          ) : (
            <div className="cart-layout">
              <section className="panel cart-panel" aria-labelledby="basket-heading">
                <div className="panel-heading"><ShoppingBag size={21} /><h2 id="basket-heading">Your basket</h2><span>{count} {count === 1 ? 'item' : 'items'}</span></div>
                <ul className="cart-lines">
                  {lines.map(({ product, quantity, amount }) => (
                    <li key={product.id} className="cart-line">
                      <div className="cart-image"><StoreImage path={product.image} width={100} alt="" /></div>
                      <div className="line-info"><h3>{product.name}</h3><p>{product.unit} · {formatPrice(product.price)} each</p></div>
                      <Quantity product={product} quantity={quantity} />
                      <strong>{formatPrice(amount)}</strong>
                      <button type="button" className="icon-button remove-button" aria-label={`Remove ${product.name}`} onClick={() => remove(product.id)}><Trash2 size={17} /></button>
                    </li>
                  ))}
                </ul>
                <div className="cart-total"><span>Items subtotal</span><strong>{formatPrice(total)}</strong></div>
                <p className="field-hint">The store confirms availability and delivery charges on WhatsApp.</p>
              </section>
              <section className="panel delivery-panel" aria-labelledby="delivery-heading">
                <div className="panel-heading"><MapPin size={21} /><h2 id="delivery-heading">Delivery details</h2></div>
                <form id="delivery-form" className="field-stack" onSubmit={order} onChange={() => error && setError('')}>
                  <label>Full name<input name="name" placeholder="Enter your name" autoComplete="name" minLength={2} maxLength={80} required /></label>
                  <label>Mobile number<span className="phone-field"><span>+91</span><input name="mobile" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile number" maxLength={18} required /></span></label>
                  <label>Delivery address<textarea name="address" autoComplete="street-address" placeholder="House number, street and locality" minLength={5} maxLength={240} rows={3} required /></label>
                  <div className="field-row">
                    <label>Town / city<input name="city" autoComplete="address-level2" placeholder="Town or city" minLength={2} maxLength={60} required /></label>
                    <label>PIN code<input name="pincode" autoComplete="postal-code" inputMode="numeric" placeholder="6-digit PIN" pattern="[1-9][0-9]{5}" maxLength={6} required /></label>
                  </div>
                  {error && <p className="error-text" role="alert">{error}</p>}
                  {available && !whatsappPhone && <p className="notice">WhatsApp ordering opens once THIYA MART sets its store number.</p>}
                  {onlinePaymentMode === 'disabled' ? <p className="field-hint">Online payment is not enabled yet. Cash on Delivery is available.</p> : <button type="button" className="button button-primary order-button" onClick={() => void payOnline()} disabled={placing || !available || missing.length > 0}>{placing ? 'Opening secure payment…' : onlinePaymentMode === 'test' ? 'Test payment with Razorpay' : 'Pay Online with Razorpay'}</button>}
                  <button type="button" className="button button-secondary order-button" onClick={() => void placeCodOrder()} disabled={placing || !available || missing.length > 0}>{placing ? 'Placing order…' : 'Place Cash on Delivery Order'}</button>
                  {whatsappPhone && <button type="submit" className="button button-secondary order-button" disabled={placing || !available || missing.length > 0}><MessageCircle size={20} /> Order on WhatsApp</button>}
                  <p className="field-hint">Online payments are confirmed by the server before the order is marked paid. Cash on Delivery remains available.</p>
                </form>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  )
}
