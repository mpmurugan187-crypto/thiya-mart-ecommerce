import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { ChevronRight, MapPin, MessageCircle, Search, ShoppingBasket, ShoppingBag, Truck } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useCart } from '@/lib/cart'

export function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="THIYA MART home">
      <span className="wordmark-mark"><ShoppingBasket size={25} strokeWidth={2.3} /></span>
      <span>THIYA<span className="wordmark-accent"> MART</span></span>
    </Link>
  )
}

function SearchBox() {
  const navigate = useNavigate()
  const location = useLocation()
  const activeSearch = location.pathname === '/' ? new URLSearchParams(location.searchStr).get('q') ?? '' : ''
  return <SearchForm key={activeSearch} initialQuery={activeSearch} onSearch={(q) => void navigate({
    to: '/', search: { q }, hash: 'shop',
  })} />
}

function SearchForm({ initialQuery, onSearch }: { initialQuery: string; onSearch: (q: string) => void }) {
  const [query, setQuery] = useState(initialQuery)

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearch(query.trim())
  }

  return (
    <form className="search-box" role="search" onSubmit={search}>
      <Search size={19} aria-hidden="true" />
      <input type="search" aria-label="Search products" placeholder="Search for rice, spices, vegetables…" value={query} maxLength={80} onChange={(event) => setQuery(event.currentTarget.value)} />
      <button type="submit">Search</button>
    </form>
  )
}

export function StoreLayout({ children }: { children: ReactNode }) {
  const { count } = useCart()
  const { pathname } = useLocation()
  const home = pathname === '/'
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="delivery-strip"><Truck size={15} /> Delivering across Tamil Nadu</div>
      <header className="site-header">
        <div className="container header-main">
          <Wordmark />
          <SearchBox />
          <div className="header-actions">
            <span className="header-location"><MapPin size={19} /> Tamil Nadu, India</span>
            <Link to="/cart" className="basket-link" aria-label={`Cart, ${count} items`}>
              <ShoppingBag size={18} /><span className="basket-label">Cart</span><span className="basket-count">{count}</span>
            </Link>
          </div>
        </div>
        <div className="nav-wrap">
          <div className="container nav-inner">
            <nav aria-label="Main navigation">
              <Link to="/" className={home ? 'home-link' : undefined}>Home</Link>
              <Link to="/" hash="categories">Categories</Link>
              <Link to="/" hash="shop">Shop All</Link>
              <Link to="/" hash="how-to-order">How to Order</Link>
              <Link to="/seller-register">Become a Seller</Link>
              <Link to="/seller">Seller Portal</Link>
              <Link to="/account">My Account</Link>
              <Link to="/complaints">Help & Complaints</Link>
              <Link to="/complaint-status">Track complaint</Link>
              <Link to="/order-status">Track order</Link>
            </nav>
            <Link to="/" hash="how-to-order" className="nav-whatsapp"><MessageCircle size={16} /> WhatsApp Ordering</Link>
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div><Wordmark /><p>Your neighbourhood grocery store, online.</p></div>
          <nav aria-label="Footer navigation">
            <Link to="/" hash="shop">Shop groceries <ChevronRight size={15} /></Link>
            <Link to="/" hash="how-to-order">How to order <ChevronRight size={15} /></Link>
            <Link to="/seller-register">Become a seller <ChevronRight size={15} /></Link>
            <Link to="/seller">Seller portal <ChevronRight size={15} /></Link>
            <Link to="/account">My account <ChevronRight size={15} /></Link>
            <Link to="/complaints">Help & complaints <ChevronRight size={15} /></Link>
            <Link to="/complaint-status">Track complaint <ChevronRight size={15} /></Link>
            <Link to="/order-status">Track order <ChevronRight size={15} /></Link>
            <Link to="/admin">Store admin <ChevronRight size={15} /></Link>
          </nav>
        </div>
        <div className="container footer-bottom"><span>© THIYA MART</span><span><MapPin size={14} /> Tamil Nadu, India</span></div>
      </footer>
    </>
  )
}
