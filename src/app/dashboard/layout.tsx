import Link from 'next/link'
import { LayoutDashboard, UtensilsCrossed, BarChart3, LogOut } from 'lucide-react'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-brand-dark border-r border-zinc-800 flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-zinc-800">
          <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Restaurant</p>
          <span className="text-xl font-black logo-accent">Ehso&apos;s</span>
          <span className="text-xl font-black text-white ml-1.5">Burger</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          {[
            { href: '/dashboard', icon: LayoutDashboard, label: 'Übersicht' },
            { href: '/dashboard/bestellungen', icon: UtensilsCrossed, label: 'Bestellungen' },
            { href: '/dashboard/menue', icon: BarChart3, label: 'Menü verwalten' },
          ].map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all text-sm font-medium"
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-zinc-800">
          <form action="/api/auth/signout" method="POST">
            <button
              type="submit"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-400 hover:text-brand-primary hover:bg-brand-primary/10 transition-all text-sm font-medium w-full"
            >
              <LogOut size={16} />
              Abmelden
            </button>
          </form>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
