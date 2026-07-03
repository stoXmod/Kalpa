import type { Metadata } from 'next'
import { Signika_Negative, Mukta_Malar } from 'next/font/google'
import './globals.css'
import Providers from '@/components/Providers'

const signika = Signika_Negative({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-signika',
  display: 'swap',
})

const mukta = Mukta_Malar({
  subsets: ['latin', 'tamil'],
  weight: ['200', '300', '400', '500', '600', '700', '800'],
  variable: '--font-mukta',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Kalpa — Your Kapruka Shopping Guide',
  description:
    "Shop Sri Lanka's largest e-commerce store with Kalpa, your AI shopping guide. Find gifts, cakes, flowers and more — delivered anywhere in Sri Lanka.",
  openGraph: {
    title: 'Kalpa — Kapruka AI Shopping Guide',
    description:
      "Sri Lanka's first AI shopping agent. Find, compare, and order anything on Kapruka in a conversation.",
    images: ['https://www.kapruka.com/static/image/logo.jpg?v2'],
    type: 'website',
  },
  icons: {
    icon: 'https://www.kapruka.com/static/icons/favicon-96x96_1.png?v4',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${signika.variable} ${mukta.variable} antialiased h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
