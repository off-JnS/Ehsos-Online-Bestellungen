'use client'

import Link from 'next/link'
import { ShoppingCart, User, LogOut, LayoutDashboard } from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'

export default function Navbar() {
  const itemCount = useCartStore((s) => s.itemCount())
  const router = useRouter()
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [role, setRole] = useState<string | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const demo = localStorage.getItem('ehsos-demo') === 'true'
    setIsDemo(demo)
    // Skip Supabase auth check entirely in demo mode or when not configured
    if (demo) return
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user)
      if (data.user) {
        supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single()
          .then(({ data: p }) => setRole(p?.role ?? null))
      }
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-brand-darker/95 backdrop-blur-sm">
      {isDemo && (
        <div className="bg-brand-primary/10 border-b border-brand-primary/20 text-brand-primary text-xs text-center py-1.5 font-medium">
          🎭 Demo-Modus aktiv –{' '}
          <button
            onClick={() => { localStorage.removeItem('ehsos-demo'); setIsDemo(false) }}
            className="underline hover:no-underline"
          >
            beenden
          </button>
        </div>
      )}
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <span className="logo text-white">
            EHSO'S
          </span>
          <span className="logo-accent logo">
            BURGER
          </span>
        </Link>

        {/* Nav-Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-400">
          <Link href="/" className="hover:text-white transition-colors">
            Menü
          </Link>
          <Link href="/bestellung" className="hover:text-white transition-colors">
            Meine Bestellungen
          </Link>
        </nav>

        {/* Aktionen */}
        <div className="flex items-center gap-3">
          {role === 'restaurant' && (
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
            >
              <LayoutDashboard size={16} />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
          )}

          {user && (
            <Link
              href="/profil"
              className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
            >
              <User size={16} />
              <span className="hidden sm:inline">Profil</span>
            </Link>
          )}

          {user ? (
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-brand-primary transition-colors"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Abmelden</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              Anmelden
            </Link>
          )}

          <Link
            href="/warenkorb"
            className="relative flex items-center gap-2 btn btn-primary text-sm"
          >
            <ShoppingCart size={16} />
            <span className="hidden sm:inline">Warenkorb</span>
              {mounted && itemCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-brand-primary text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {itemCount}
                </span>
              )}
          </Link>
        </div>
      </div>
    </header>
  )
}
