import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'
import { StoreLayout } from '@/components/StoreLayout'
import { CartProvider } from '@/lib/cart'
import '../styles.css'

const siteName = 'THIYA MART'
const siteDescription = 'Shop fresh produce, pantry staples and everyday essentials from Tamil Nadu. Build your basket and order on WhatsApp.'

export const Route = createRootRoute({
  head: () => ({
    meta: [{ name: 'google-site-verification', content: 'FqCfxSxiliJbOgJyhfxAYOMlQN28i0zlpKIjGMbaPjI' },
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: siteName },
      { name: 'description', content: siteDescription },
      { property: 'og:title', content: siteName },
      { property: 'og:description', content: siteDescription },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap' },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  useEffect(() => {
    const hash = window.location.hash
    if (window.location.pathname === '/' && /^#(?:invite|recovery)_token=/.test(hash)) {
      window.location.replace('/admin' + hash)
    }
  }, [])
  return (
    <html lang="en-IN">
      <head><HeadContent /></head>
      <body>
        <CartProvider><StoreLayout>{children}</StoreLayout></CartProvider>
        <Scripts />
      </body>
    </html>
  )
}
