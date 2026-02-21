import type { Metadata } from 'next'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Luma Growth Lab \u2014 Growth Systems for B2B Founders',
    template: '%s | Luma Growth Lab',
  },
  description:
    "We build the growth systems that compound. For B2B founders doing \u20b98\u201320Cr who've outgrown spray-and-pray.",
  keywords: ['B2B growth', 'growth systems', 'revenue scaling', 'founder consultancy', 'India'],
  openGraph: {
    title: 'Luma Growth Lab',
    description: "Growth systems for founders who've outgrown guesswork.",
    type: 'website',
    locale: 'en_IN',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Runtime font load — no build-time network required */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
