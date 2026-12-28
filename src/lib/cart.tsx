import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export const maxQuantity = 99
const storageKey = 'thiya-mart-basket'
type Quantities = Record<string, number>

const CartContext = createContext<{
  quantities: Quantities
  count: number
  ready: boolean
  change: (id: string, amount: number) => void
  remove: (id: string) => void
  clear: () => void
} | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [quantities, setQuantities] = useState<Quantities>({})
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        setQuantities(Object.fromEntries(Object.entries(saved).filter(
          ([id, quantity]) => /^[a-z0-9-]{1,80}$/.test(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= maxQuantity,
        )))
      }
    } catch {
      // The basket can still be used during this visit.
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(quantities))
    } catch {
      // The basket can still be used during this visit.
    }
  }, [quantities, ready])

  function change(id: string, amount: number) {
    setQuantities((current) => {
      const next = { ...current }
      const quantity = Math.min(maxQuantity, (current[id] ?? 0) + amount)
      if (quantity > 0) next[id] = quantity
      else delete next[id]
      return next
    })
  }

  function remove(id: string) {
    setQuantities((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  function clear() { setQuantities({}) }

  const count = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0)
  return <CartContext.Provider value={{ quantities, count, ready, change, remove, clear }}>{children}</CartContext.Provider>
}

export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('The basket is unavailable.')
  return cart
}
