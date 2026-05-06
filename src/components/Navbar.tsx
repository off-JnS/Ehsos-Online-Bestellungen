'use client'

import Link from 'next/link'
import Image from 'next/image'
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
  const [isTestUser, setIsTestUser] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (localStorage.getItem('ehsos-test-user') === 'true') {
      setIsTestUser(true)
      return
    }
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
    if (isTestUser) {
      localStorage.removeItem('ehsos-test-user')
      setIsTestUser(false)
      router.push('/login')
      return
    }
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-brand-darker/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center">
          <Image
            src="/images/sonstiges/logo.png"
            alt="Ehso's Burger"
            width={52}
            height={52}
            className="rounded-full"
            priority
          />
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

          {(user || isTestUser) && (
            <Link
              href="/profil"
              className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
            >
              <span className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center transition-colors shrink-0">
                <User size={15} />
              </span>
              <span className="hidden sm:inline">Profil</span>
            </Link>
          )}

          {(user || isTestUser) ? (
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
