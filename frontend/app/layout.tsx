import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { AuthProvider } from '../context/AuthContext'
import { FontSizeProvider } from '../context/FontSizeContext'
import './globals.css'
import 'leaflet/dist/leaflet.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'Shamba Records – Field Monitoring Platform',
  description: 'Track fields, monitor crop stages, and coordinate farm operations across your teams in real time.',
  generator: 'Shamba Records',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <FontSizeProvider>
          <AuthProvider>
            {children}
            <Analytics />
          </AuthProvider>
        </FontSizeProvider>
      </body>
    </html>
  )
}
