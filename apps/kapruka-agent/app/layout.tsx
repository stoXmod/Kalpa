import type { Metadata } from 'next'
import { Noto_Sans_Sinhala } from 'next/font/google'
import './globals.css'
import Providers from '@/components/Providers'

const sinhalaFont = Noto_Sans_Sinhala({
  subsets: ['sinhala'],
  weight: ['400', '600', '700'],
  variable: '--font-sinhala',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Kavi — Your Kapruka Shopping Guide',
  description:
    "Shop Sri Lanka's largest e-commerce store with Kavi, your AI shopping guide. Find gifts, cakes, flowers and more — delivered anywhere in Sri Lanka.",
  openGraph: {
    title: 'Kavi — Kapruka AI Shopping Guide',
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
      className={`${sinhalaFont.variable} antialiased h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
