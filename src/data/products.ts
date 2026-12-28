export const categories = [
  { id: 'produce', name: 'Fresh Produce', image: '/img/cat-produce.webp', tint: '#e4ecc8' },
  { id: 'grains', name: 'Rice & Pulses', image: '/img/cat-grains.webp', tint: '#f4e9ce' },
  { id: 'spices', name: 'Spices & Masalas', image: '/img/cat-spices.webp', tint: '#f8e3d5' },
  { id: 'oils', name: 'Oils & Ghee', image: '/img/cat-oils.webp', tint: '#f5e8bf' },
  { id: 'snacks', name: 'Snacks & Drinks', image: '/img/cat-snacks.webp', tint: '#f4dfd8' },
  { id: 'home', name: 'Home Essentials', image: '/img/cat-home.webp', tint: '#dfebe0' },
] as const

export type Category = (typeof categories)[number]['id']

export type Product = {
  id: string
  name: string
  category: string
  unit: string
  price: number
  image: string
  featured: boolean
  sellerName?: string | null
}

const sample = (
  id: string, name: string, category: Category, unit: string, rupees: number, featured = false,
): Product => ({ id, name, category, unit, price: rupees * 100, image: `/img/${id}.webp`, featured })

export const sampleProducts = [
  sample('tomatoes', 'Farm Fresh Tomatoes', 'produce', '500 g', 32, true),
  sample('rice', 'Ponni Boiled Rice', 'grains', '1 kg', 79, true),
  sample('turmeric', 'Turmeric Powder', 'spices', '100 g', 45, true),
  sample('ghee', 'Pure Cow Ghee', 'oils', '200 ml', 249, true),
  sample('bananas', 'Poovan Bananas', 'produce', '6 pieces', 55),
  sample('toor-dal', 'Toor Dal', 'grains', '500 g', 108),
  sample('murukku', 'Traditional Murukku', 'snacks', '200 g', 89),
  sample('coffee', 'South Indian Filter Coffee', 'snacks', '200 g', 159),
  sample('onions', 'Small Onions', 'produce', '500 g', 58),
  sample('cumin', 'Whole Cumin Seeds', 'spices', '100 g', 62),
  sample('coconut-oil', 'Cold Pressed Coconut Oil', 'oils', '500 ml', 229),
  sample('dishwash', 'Lime Dishwashing Liquid', 'home', '500 ml', 98),
]

export const categoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? id

export const imageSrc = (path: string, width: number, height?: number) => {
  if (!path.startsWith('/img/')) return path
  return `/.netlify/images?url=${encodeURIComponent(path)}&w=${width}${height ? `&h=${height}&fit=cover` : ''}&fm=webp`
}

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
})

export const formatPrice = (paise: number) => money.format(paise / 100)
