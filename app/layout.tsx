import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'
import SmoothScrollProvider from '@/components/SmoothScrollProvider'
import Navbar from '@/components/ui/Navbar'
import Footer from '@/components/Footer'
import { seoCopy } from '@/content/copy'

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
})

const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  weight: ['300', '400', '500', '700'],
  display: 'swap',
})

// TODO B1/F7: reemplazar por el dominio real cuando exista
export const metadata: Metadata = {
  metadataBase: new URL('https://tudominio.com'),
  title: seoCopy.title,
  description: seoCopy.description,
  openGraph: {
    title: seoCopy.title,
    description: seoCopy.description,
    images: [{ url: seoCopy.image }],
    locale: 'es_BO',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: seoCopy.title,
    description: seoCopy.description,
    images: [seoCopy.image],
  },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${spaceGrotesk.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            try {
              var params = new URLSearchParams(window.location.search);
              if (params.get('from')) {
                var style = document.createElement('style');
                style.id = 'hide-intro-style';
                style.textContent = '#intro-hero-wrapper { visibility: hidden !important; }';
                document.head.appendChild(style);
                var savedY = parseInt(sessionStorage.getItem('zoomScrollY') || '0');
                history.scrollRestoration = 'manual';
                window.scrollTo(0, savedY);
              }
            } catch(e) {}
          })();
        `}} />
      </head>
      <body>
        <SmoothScrollProvider>
          {children}
          <Footer />
        </SmoothScrollProvider>
        <Navbar />
      </body>
    </html>
  )
}
