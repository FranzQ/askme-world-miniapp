import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AskMe - World ID Mini App',
  description: 'Verify ENS fields with World ID',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

