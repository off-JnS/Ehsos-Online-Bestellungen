import Navbar from '@/components/Navbar'
import MenuPrompt from '@/components/MenuPrompt'

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <MenuPrompt />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-zinc-800 py-8 text-center text-zinc-500 text-sm">
        <p>© {new Date().getFullYear()} Ehso&apos;s Burger. Alle Rechte vorbehalten.</p>
        <p className="mt-1">Öffnungszeiten: Mo–Sa 11:00–22:00 | So 12:00–21:00</p>
      </footer>
    </div>
  )
}
