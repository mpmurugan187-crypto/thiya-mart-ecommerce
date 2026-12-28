import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Leaf, MessageCircle, SearchX, ShoppingBasket, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { handleAuthCallback } from '@netlify/identity'
import { categories, categoryName, imageSrc } from '@/data/products'
import { ProductCard } from '@/components/ProductCard'
import { StoreImage } from '@/components/StoreImage'
import { getStore } from '@/lib/store.functions'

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
          <p className="hero-kicker"><Leaf size={15} /> TAMIL NADU’S ONLINE GROCERY STORE</p>
          <h1 id="hero-heading">Fresh finds for<br /><em>every home.</em></h1>
          <p className="hero-description">From farm-fresh produce to pantry favourites, shop your everyday essentials right here.</p>
          <Link to="/" hash="shop" className="button button-primary">Shop groceries <ArrowRight size={18} /></Link>
        </div>
      </section>

      <div className="store-benefits" aria-label="Shopping at THIYA MART">
        <div><span className="benefit-icon"><Leaf size={20} /></span><span><strong>Fresh picks</strong><small>Produce and pantry staples</small></span></div>
        <div><span className="benefit-icon"><Truck size={20} /></span><span><strong>Tamil Nadu delivery</strong><small>Check delivery in your area</small></span></div>
        <Link to="/" hash="how-to-order"><span className="benefit-icon"><MessageCircle size={20} /></span><span><strong>Order on WhatsApp</strong><small>Confirm with the store directly</small></span></Link>
      </div>

      <section id="categories" className="category-section" aria-labelledby="category-heading">
        <div className="section-heading">
          <h2 id="category-heading">Shop by category</h2>
          <Link to="/" hash="shop" className="text-link">View all products <ArrowRight size={17} /></Link>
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
          <label className="sort-label">Sort by <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.currentTarget.value)}>
            <option value="featured">Featured</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select></label>
        </div>
        <nav className="filter-bar" aria-label="Filter products by category">
          <Link to="/" hash="shop" search={{ q }} aria-current={!category ? 'true' : undefined}>All products</Link>
          {categories.map((entry) => (
            <Link key={entry.id} to="/" hash="shop" search={{ q, category: entry.id }} aria-current={category === entry.id ? 'true' : undefined}>{entry.name}</Link>
          ))}
        </nav>
        {!available && <p className="notice" role="status">The live catalog is temporarily unavailable. Sample products are shown below.</p>}
        {results.length ? <div className="product-grid">{results.map((product) => <ProductCard key={product.id} product={product} />)}</div> : (
          <div className="empty-panel">
            {q ? <SearchX size={32} /> : <ShoppingBasket size={32} />}
            <h3>{q ? 'No matching products' : 'No products here yet'}</h3>
            <p>{q ? 'Try a different search or browse the full catalog.' : 'Browse the full catalog to see what’s available.'}</p>
            <Link to="/" hash="shop" className="button button-secondary">View all products</Link>
          </div>
        )}
      </section>

      <section id="how-to-order" className="order-banner">
        <span className="order-icon"><MessageCircle size={27} /></span>
        <div><h2>How to order</h2><p>Add groceries to your cart, enter your delivery details, then send your order to the store on WhatsApp.</p></div>
        <Link to="/cart" className="button button-secondary">Go to cart <ArrowRight size={17} /></Link>
      </section>
    </div>
  )
}
