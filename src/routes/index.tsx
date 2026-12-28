import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Leaf, MessageCircle, SearchX, ShoppingBasket, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { handleAuthCallback } from '@netlify/identity'
import { categories, categoryName, imageSrc } from '@/data/products'
import { ProductCard } from '@/components/ProductCard'
import { StoreImage } from '@/components/StoreImage'
import { getStore } from '@/lib/store.functions'
import { useStoreLanguage } from '@/components/StoreLayout'

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { q?: string; category?: string } => ({
    q: typeof search.q === 'string' ? search.q.trim().slice(0, 80) || undefined : undefined,
    category: categories.find((category) => category.id === search.category)?.id,
  }),
  loader: () => getStore(),
  component: Storefront,
})

function Storefront() {
  const { products, available } = Route.useLoaderData()
  const { language } = useStoreLanguage()
  const copy = {
    en: { kicker: 'TAMIL NADU’S ONLINE GROCERY STORE', title: 'Fresh finds for', emphasis: 'every home.', description: 'From farm-fresh produce to pantry favourites, shop your everyday essentials right here.', shop: 'Shop groceries', benefits: ['Fresh picks', 'Produce and pantry staples', 'Tamil Nadu delivery', 'Check delivery in your area', 'Order on WhatsApp', 'Confirm with the store directly'], categories: 'Shop by category', viewAll: 'View all products', sort: 'Sort by', featured: 'Featured', low: 'Price: low to high', high: 'Price: high to low', all: 'All products', unavailable: 'The live catalog is temporarily unavailable. Sample products are shown below.', noMatch: 'No matching products', noProducts: 'No products here yet', tryAgain: 'Try a different search or browse the full catalog.', browse: 'Browse the full catalog to see what’s available.', howTitle: 'How to order', howText: 'Add groceries to your cart, enter your delivery details, then send your order to the store on WhatsApp.', cart: 'Go to cart' },
    ta: { kicker: 'தமிழ்நாட்டின் ஆன்லைன் மளிகைக் கடை', title: 'ஒவ்வொரு வீட்டிற்கும்', emphasis: 'புதிய பொருட்கள்.', description: 'பண்ணையில் விளையும் புதிய காய்கறிகள் முதல் அன்றாட மளிகைப் பொருட்கள் வரை இங்கே வாங்குங்கள்.', shop: 'மளிகைப் பொருட்கள் வாங்க', benefits: ['புதிய பொருட்கள்', 'காய்கறிகள் மற்றும் மளிகை', 'தமிழ்நாடு டெலிவரி', 'உங்கள் பகுதியில் கிடைக்குமா என பார்க்கவும்', 'WhatsApp ஆர்டர்', 'கடையுடன் நேரடியாக உறுதி செய்யவும்'], categories: 'வகை வாரியாக வாங்குங்கள்', viewAll: 'அனைத்து பொருட்களையும் பார்க்க', sort: 'வரிசைப்படுத்து', featured: 'சிறப்பு', low: 'குறைந்த விலை முதல்', high: 'அதிக விலை முதல்', all: 'அனைத்து பொருட்கள்', unavailable: 'நேரடி பட்டியல் தற்காலிகமாக கிடைக்கவில்லை. மாதிரி பொருட்கள் காட்டப்படுகின்றன.', noMatch: 'பொருட்கள் கிடைக்கவில்லை', noProducts: 'இங்கு இன்னும் பொருட்கள் இல்லை', tryAgain: 'வேறு சொல்லைத் தேடுங்கள் அல்லது அனைத்து பொருட்களையும் பாருங்கள்.', browse: 'கிடைக்கும் பொருட்களைப் பார்க்க பட்டியலைத் திறக்கவும்.', howTitle: 'ஆர்டர் செய்வது எப்படி', howText: 'பொருட்களை கூடையில் சேர்த்து, முகவரியை உள்ளிட்டு, WhatsApp மூலம் கடைக்கு ஆர்டரை அனுப்புங்கள்.', cart: 'கூடைக்குச் செல்ல' },
    hi: { kicker: 'तमिलनाडु की ऑनलाइन किराना दुकान', title: 'हर घर के लिए', emphasis: 'ताज़ा सामान।', description: 'ताज़ी सब्ज़ियों से लेकर रोज़मर्रा के किराने तक, अपनी ज़रूरत का सामान यहाँ खरीदें।', shop: 'किराना खरीदें', benefits: ['ताज़ा सामान', 'सब्ज़ियाँ और किराना', 'तमिलनाडु डिलीवरी', 'अपने क्षेत्र में डिलीवरी देखें', 'WhatsApp ऑर्डर', 'दुकान से सीधे पुष्टि करें'], categories: 'श्रेणी के अनुसार खरीदें', viewAll: 'सभी उत्पाद देखें', sort: 'क्रमबद्ध करें', featured: 'विशेष', low: 'कम कीमत पहले', high: 'अधिक कीमत पहले', all: 'सभी उत्पाद', unavailable: 'लाइव सूची अभी उपलब्ध नहीं है। नमूना उत्पाद दिखाए जा रहे हैं।', noMatch: 'कोई उत्पाद नहीं मिला', noProducts: 'यहाँ अभी उत्पाद नहीं हैं', tryAgain: 'दूसरा शब्द खोजें या सभी उत्पाद देखें।', browse: 'उपलब्ध उत्पाद देखने के लिए पूरी सूची देखें।', howTitle: 'ऑर्डर कैसे करें', howText: 'सामान कार्ट में जोड़ें, डिलीवरी विवरण भरें और WhatsApp पर दुकान को ऑर्डर भेजें।', cart: 'कार्ट खोलें' },
  }[language]
  useEffect(() => {
    if (!window.location.hash) return
    void handleAuthCallback().catch(() => undefined)
  }, [])
  const { q, category } = Route.useSearch()
  const [sort, setSort] = useState('featured')
  const terms = q?.toLocaleLowerCase('en-IN').split(/\s+/) ?? []
  const results = products.filter((product) => {
    const searchable = `${product.name} ${categoryName(product.category)} ${product.unit}`.toLocaleLowerCase('en-IN')
    return (!category || product.category === category) && terms.every((term) => searchable.includes(term))
  })
  if (sort === 'price-low') results.sort((a, b) => a.price - b.price)
  if (sort === 'price-high') results.sort((a, b) => b.price - a.price)

  const heading = q ? `Results for “${q}”` : category ? categoryName(category) : 'Shop everyday essentials'

  return (
    <div className="container storefront">
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-image">
          <StoreImage path="/img/hero.webp" width={1000} alt="" fetchPriority="high" srcSet={`${imageSrc('/img/hero.webp', 640)} 640w, ${imageSrc('/img/hero.webp', 1100)} 1100w`} sizes="(max-width: 680px) 100vw, 65vw" />
        </div>
        <div className="hero-content">
          <p className="hero-kicker"><Leaf size={15} /> {copy.kicker}</p>
          <h1 id="hero-heading">{copy.title}<br /><em>{copy.emphasis}</em></h1>
          <p className="hero-description">{copy.description}</p>
          <Link to="/" hash="shop" className="button button-primary">{copy.shop} <ArrowRight size={18} /></Link>
        </div>
      </section>

      <div className="store-benefits" aria-label="Shopping at THIYA MART">
        <div><span className="benefit-icon"><Leaf size={20} /></span><span><strong>{copy.benefits[0]}</strong><small>{copy.benefits[1]}</small></span></div>
        <div><span className="benefit-icon"><Truck size={20} /></span><span><strong>{copy.benefits[2]}</strong><small>{copy.benefits[3]}</small></span></div>
        <Link to="/" hash="how-to-order"><span className="benefit-icon"><MessageCircle size={20} /></span><span><strong>{copy.benefits[4]}</strong><small>{copy.benefits[5]}</small></span></Link>
      </div>

      <section id="categories" className="category-section" aria-labelledby="category-heading">
        <div className="section-heading">
          <h2 id="category-heading">{copy.categories}</h2>
          <Link to="/" hash="shop" className="text-link">{copy.viewAll} <ArrowRight size={17} /></Link>
        </div>
        <div className="category-grid">
          {categories.map((entry) => (
            <Link key={entry.id} to="/" search={{ category: entry.id }} hash="shop" className="category-card" style={{ background: entry.tint }}>
              <StoreImage path={entry.image} width={320} height={230} alt="" loading="lazy" />
              <span>{entry.name}<ArrowRight size={14} aria-hidden="true" /></span>
            </Link>
          ))}
        </div>
      </section>

      <section id="shop" className="catalog-section" aria-labelledby="catalog-heading">
        <div className="section-heading catalog-heading">
          <div><h2 id="catalog-heading">{heading}</h2><p aria-live="polite">{results.length} {results.length === 1 ? 'product' : 'products'}</p></div>
          <label className="sort-label">{copy.sort} <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.currentTarget.value)}>
            <option value="featured">{copy.featured}</option>
            <option value="price-low">{copy.low}</option>
            <option value="price-high">{copy.high}</option>
          </select></label>
        </div>
        <nav className="filter-bar" aria-label="Filter products by category">
          <Link to="/" hash="shop" search={{ q }} aria-current={!category ? 'true' : undefined}>{copy.all}</Link>
          {categories.map((entry) => (
            <Link key={entry.id} to="/" hash="shop" search={{ q, category: entry.id }} aria-current={category === entry.id ? 'true' : undefined}>{entry.name}</Link>
          ))}
        </nav>
        {!available && <p className="notice" role="status">{copy.unavailable}</p>}
        {results.length ? <div className="product-grid">{results.map((product) => <ProductCard key={product.id} product={product} />)}</div> : (
          <div className="empty-panel">
            {q ? <SearchX size={32} /> : <ShoppingBasket size={32} />}
            <h3>{q ? copy.noMatch : copy.noProducts}</h3>
            <p>{q ? copy.tryAgain : copy.browse}</p>
            <Link to="/" hash="shop" className="button button-secondary">{copy.viewAll}</Link>
          </div>
        )}
      </section>

      <section id="how-to-order" className="order-banner">
        <span className="order-icon"><MessageCircle size={27} /></span>
        <div><h2>{copy.howTitle}</h2><p>{copy.howText}</p></div>
        <Link to="/cart" className="button button-secondary">{copy.cart} <ArrowRight size={17} /></Link>
      </section>
    </div>
  )
}
