import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'react-hot-toast'

export const metadata: Metadata = {
  title: "Ehso's Burger – Online Bestellung",
  description: 'Bestelle frische Burger, Beilagen und Getränke direkt online. Lieferung & Abholung verfügbar.',
  keywords: ['burger', 'online bestellen', 'lieferung', 'fast food'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="de">
      <body>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#2A2A2A',
              color: '#F5F5F5',
              border: '1px solid #3f3f46',
              borderRadius: '12px',
            },
            success: {
              iconTheme: { primary: '#E63946', secondary: '#fff' },
            },
          }}
        />
      </body>
    </html>
  )
}
