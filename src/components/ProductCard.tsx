import { Minus, Plus, ShoppingBasket } from 'lucide-react'
import { categoryName, formatPrice, type Product } from '@/data/products'
import { maxQuantity, useCart } from '@/lib/cart'
import { StoreImage } from './StoreImage'

export function Quantity({ product, quantity }: { product: Product; quantity: number }) {
  const { change } = useCart()
  return (
    <div className="quantity" role="group" aria-label={`Quantity for ${product.name}`}>
      <button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => change(product.id, -1)}><Minus size={15} /></button>
      <span aria-live="polite">{quantity}</span>
      <button type="button" aria-label={`Increase ${product.name} quantity`} disabled={quantity >= maxQuantity} onClick={() => change(product.id, 1)}><Plus size={15} /></button>
    </div>
  )
}

export function ProductCard({ product }: { product: Product }) {
  const { ready, quantities, change } = useCart()
  const quantity = quantities[product.id] ?? 0
  return (
    <article className="product-card">
      <div className="product-image">
        <ShoppingBasket className="image-placeholder" aria-hidden="true" size={36} />
        <StoreImage path={product.image} width={420} alt={product.name} loading="lazy" />
      </div>
      <div className="product-info">
        <p className="product-category">{categoryName(product.category)}</p>
        <h3>{product.name}</h3>
        <p className="product-unit">{product.unit}</p>
        {product.sellerName && <p className="product-unit">Sold by {product.sellerName}</p>}
        <div className="product-purchase">
          <strong>{formatPrice(product.price)}</strong>
          {quantity ? <Quantity product={product} quantity={quantity} /> : (
            <button className="add-button" type="button" disabled={!ready} aria-label={`Add ${product.name} to cart`} onClick={() => change(product.id, 1)}>
              <Plus size={16} /> Add
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
