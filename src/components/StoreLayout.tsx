import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { ChevronRight, MapPin, MessageCircle, Search, ShoppingBasket, ShoppingBag, Truck } from 'lucide-react'
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useCart } from '@/lib/cart'

export type StoreLanguage = 'en' | 'ta' | 'hi'

const translations: Record<StoreLanguage, Record<string, string>> = {
  en: {
    home: 'Home', categories: 'Categories', shop: 'Shop All', how: 'How to Order',
    becomeSeller: 'Become a Seller', sellerPortal: 'Seller Portal', account: 'My Account',
    help: 'Help & Complaints', trackComplaint: 'Track complaint', trackOrder: 'Track order',
    search: 'Search', searchLabel: 'Search products', searchPlaceholder: 'Search for rice, spices, vegetables…',
    cart: 'Cart', skip: 'Skip to content', delivery: 'Delivering across Tamil Nadu',
    whatsapp: 'WhatsApp Ordering', tagline: 'Your neighbourhood grocery store, online.',
    shopGroceries: 'Shop groceries', howOrder: 'How to order', admin: 'Store admin',
  },
  ta: {
    home: 'முகப்பு', categories: 'வகைகள்', shop: 'அனைத்து பொருட்கள்', how: 'ஆர்டர் செய்வது எப்படி',
    becomeSeller: 'விற்பனையாளராக சேர', sellerPortal: 'விற்பனையாளர் பகுதி', account: 'என் கணக்கு',
    help: 'உதவி & புகார்கள்', trackComplaint: 'புகார் நிலை', trackOrder: 'ஆர்டர் நிலை',
    search: 'தேடு', searchLabel: 'பொருட்களை தேடுங்கள்', searchPlaceholder: 'அரிசி, மசாலா, காய்கறிகள் தேடுங்கள்…',
    cart: 'கூடை', skip: 'உள்ளடக்கத்திற்குச் செல்ல', delivery: 'தமிழ்நாடு முழுவதும் டெலிவரி',
    whatsapp: 'WhatsApp ஆர்டர்', tagline: 'உங்கள் அருகிலுள்ள மளிகைக் கடை — இப்போது ஆன்லைனில்.',
    shopGroceries: 'மளிகைப் பொருட்கள் வாங்க', howOrder: 'ஆர்டர் செய்வது எப்படி', admin: 'கடை நிர்வாகம்',
  },
  hi: {
    home: 'होम', categories: 'श्रेणियाँ', shop: 'सभी उत्पाद', how: 'ऑर्डर कैसे करें',
    becomeSeller: 'विक्रेता बनें', sellerPortal: 'विक्रेता पोर्टल', account: 'मेरा खाता',
    help: 'सहायता और शिकायतें', trackComplaint: 'शिकायत ट्रैक करें', trackOrder: 'ऑर्डर ट्रैक करें',
    search: 'खोजें', searchLabel: 'उत्पाद खोजें', searchPlaceholder: 'चावल, मसाले, सब्ज़ियाँ खोजें…',
    cart: 'कार्ट', skip: 'मुख्य सामग्री पर जाएँ', delivery: 'पूरे तमिलनाडु में डिलीवरी',
    whatsapp: 'WhatsApp ऑर्डर', tagline: 'आपकी नज़दीकी किराना दुकान, अब ऑनलाइन।',
    shopGroceries: 'किराना खरीदें', howOrder: 'ऑर्डर कैसे करें', admin: 'स्टोर व्यवस्थापक',
  },
}

const LanguageContext = createContext<{ language: StoreLanguage; t: (key: string) => string; setLanguage: (value: StoreLanguage) => void } | null>(null)

export function useStoreLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useStoreLanguage must be used inside StoreLayout')
  return context
}

function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<StoreLanguage>('en')
  useEffect(() => {
    const saved = window.localStorage.getItem('thiya-mart-language')
    if (saved === 'en' || saved === 'ta' || saved === 'hi') setLanguage(saved)
  }, [])
  function changeLanguage(value: StoreLanguage) {
    setLanguage(value)
    window.localStorage.setItem('thiya-mart-language', value)
  }
  const value = { language, setLanguage: changeLanguage, t: (key: string) => translations[language][key] ?? translations.en[key] ?? key }
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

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
  const { t } = useStoreLanguage()
  const activeSearch = location.pathname === '/' ? new URLSearchParams(location.searchStr).get('q') ?? '' : ''
  return <SearchForm key={activeSearch} initialQuery={activeSearch} onSearch={(q) => void navigate({
    to: '/', search: { q }, hash: 'shop',
  })} />
}

function SearchForm({ initialQuery, onSearch }: { initialQuery: string; onSearch: (q: string) => void }) {
  const [query, setQuery] = useState(initialQuery)
  const { t } = useStoreLanguage()
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearch(query.trim())
  }
  return (
    <form className="search-box" role="search" onSubmit={search}>
      <Search size={19} aria-hidden="true" />
      <input type="search" aria-label={t('searchLabel')} placeholder={t('searchPlaceholder')} value={query} maxLength={80} onChange={(event) => setQuery(event.currentTarget.value)} />
      <button type="submit">{t('search')}</button>
    </form>
  )
}

export function StoreLayout({ children }: { children: ReactNode }) {
  return <LanguageProvider><StoreLayoutContent>{children}</StoreLayoutContent></LanguageProvider>
}

function StoreLayoutContent({ children }: { children: ReactNode }) {
  const { count } = useCart()
  const { pathname } = useLocation()
  const { language, setLanguage, t } = useStoreLanguage()
  const home = pathname === '/'
  return (
    <>
      <a className="skip-link" href="#main">{t('skip')}</a>
      <div className="delivery-strip"><Truck size={15} /> {t('delivery')}</div>
      <header className="site-header">
        <div className="container header-main">
          <Wordmark />
          <SearchBox />
          <div className="header-actions">
            <label className="language-picker" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="sr-only">Language</span>
              <select aria-label="Select language" value={language} onChange={(event) => setLanguage(event.currentTarget.value as StoreLanguage)}>
                <option value="en">English</option><option value="ta">தமிழ்</option><option value="hi">हिन्दी</option>
              </select>
            </label>
            <span className="header-location"><MapPin size={19} /> Tamil Nadu, India</span>
            <Link to="/cart" className="basket-link" aria-label={`${t('cart')}, ${count} items`}>
              <ShoppingBag size={18} /><span className="basket-label">{t('cart')}</span><span className="basket-count">{count}</span>
            </Link>
          </div>
        </div>
        <div className="nav-wrap">
          <div className="container nav-inner">
            <nav aria-label="Main navigation">
              <Link to="/" className={home ? 'home-link' : undefined}>{t('home')}</Link>
              <Link to="/" hash="categories">{t('categories')}</Link>
              <Link to="/" hash="shop">{t('shop')}</Link>
              <Link to="/" hash="how-to-order">{t('how')}</Link>
              <Link to="/seller-register">{t('becomeSeller')}</Link>
              <Link to="/seller">{t('sellerPortal')}</Link>
              <Link to="/account">{t('account')}</Link>
              <Link to="/complaints">{t('help')}</Link>
              <Link to="/complaint-status">{t('trackComplaint')}</Link>
              <Link to="/order-status">{t('trackOrder')}</Link>
            </nav>
            <Link to="/" hash="how-to-order" className="nav-whatsapp"><MessageCircle size={16} /> {t('whatsapp')}</Link>
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div><Wordmark /><p>{t('tagline')}</p></div>
          <nav aria-label="Footer navigation">
            <Link to="/" hash="shop">{t('shopGroceries')} <ChevronRight size={15} /></Link>
            <Link to="/" hash="how-to-order">{t('howOrder')} <ChevronRight size={15} /></Link>
            <Link to="/seller-register">{t('becomeSeller')} <ChevronRight size={15} /></Link>
            <Link to="/seller">{t('sellerPortal')} <ChevronRight size={15} /></Link>
            <Link to="/account">{t('account')} <ChevronRight size={15} /></Link>
            <Link to="/complaints">{t('help')} <ChevronRight size={15} /></Link>
            <Link to="/complaint-status">{t('trackComplaint')} <ChevronRight size={15} /></Link>
            <Link to="/order-status">{t('trackOrder')} <ChevronRight size={15} /></Link>
            <Link to="/admin">{t('admin')} <ChevronRight size={15} /></Link>
          </nav>
        </div>
        <div className="container footer-bottom"><span>© THIYA MART</span><span><MapPin size={14} /> Tamil Nadu, India</span></div>
      </footer>
    </>
  )
}
