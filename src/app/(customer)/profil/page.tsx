'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatDate, formatPrice } from '@/lib/utils'
import OrderStatusBadge from '@/components/OrderStatusBadge'
import {
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Crown,
  ArrowRight,
  ShoppingBag,
  Calendar,
  BadgeCheck,
} from 'lucide-react'
import {
  LOYALTY_REQUIRED_ORDERS,
  LOYALTY_MIN_ORDER_VALUE,
  LOYALTY_DISCOUNT,
  LOYALTY_DISCOUNT_TYPE,
} from '@/types'
import type { Order, OrderStatus, Address } from '@/types'

// ── Demo data for test-user (no Supabase) ────────────────────────
const TEST_PROFILE = {
  name: 'Test Nutzer',
  email: 'test@ehsosburger.de',
  phone: '+49 000 0000000',
  created_at: new Date().toISOString(),
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function rewardLabel() {
  return LOYALTY_DISCOUNT_TYPE === 'percent'
    ? `${LOYALTY_DISCOUNT} % Rabatt`
    : `${LOYALTY_DISCOUNT} € Rabatt`
}

// ── Skeleton ─────────────────────────────────────────────────────
function Skeleton({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-lg bg-zinc-800 ${className ?? ''}`} />
  )
}

export default function ProfilPage() {
  const [mounted, setMounted] = useState(false)
  const [isTestUser, setIsTestUser] = useState(false)
  const [loading, setLoading] = useState(true)

  const [profile, setProfile] = useState<{
    name: string
    email: string
    phone?: string
    created_at: string
  } | null>(null)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loyaltyCount, setLoyaltyCount] = useState(0)

  useEffect(() => {
    setMounted(true)

    // ── Test user path ─────────────────────────────────────────
    if (typeof window !== 'undefined' && localStorage.getItem('ehsos-test-user') === 'true') {
      setIsTestUser(true)
      setProfile(TEST_PROFILE)
      setLoyaltyCount(3) // demo: 3 out of X qualifying orders
      setLoading(false)
      return
    }

    // ── Real Supabase user path ────────────────────────────────
    const supabase = createClient()

    supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user
      if (!user) {
        setLoading(false)
        return
      }

      const [profileRes, addressRes, ordersRes, loyaltyRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('name, email, phone, created_at')
          .eq('id', user.id)
          .single(),

        supabase
          .from('addresses')
          .select('*')
          .eq('user_id', user.id)
          .order('is_default', { ascending: false }),

        supabase
          .from('orders')
          .select('*, items:order_items(count)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5),

        // Count ALL qualifying orders for loyalty — not just the 5 shown above
        supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .gte('total', LOYALTY_MIN_ORDER_VALUE)
          .not('status', 'in', '("cancelled","pending")'),
      ])

      setProfile(profileRes.data ?? null)
      setAddresses((addressRes.data as Address[]) ?? [])
      setOrders((ordersRes.data as Order[]) ?? [])
      setLoyaltyCount(loyaltyRes.count ?? 0)
      setLoading(false)
    })
  }, [])

  if (!mounted) return null

  // ── Loyalty maths ─────────────────────────────────────────────
  const completedCycles = Math.floor(loyaltyCount / LOYALTY_REQUIRED_ORDERS)
  const currentCycle = loyaltyCount % LOYALTY_REQUIRED_ORDERS
  const progressPct = Math.round((currentCycle / LOYALTY_REQUIRED_ORDERS) * 100)
  const remaining = LOYALTY_REQUIRED_ORDERS - currentCycle

  // ── Loading skeleton ─────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-zinc-400 mb-4">Nicht eingeloggt.</p>
        <Link href="/login" className="btn-primary inline-flex">Anmelden</Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">

      {/* ── a) User header ───────────────────────────────────────── */}
      <div className="card p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        {/* Avatar */}
        <div className="w-16 h-16 rounded-full bg-brand-primary flex items-center justify-center shrink-0">
          <span className="text-black font-black text-xl">{getInitials(profile.name)}</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-black text-white">{profile.name}</h1>
            {isTestUser && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-700 text-zinc-300 border border-zinc-600">
                Test-Konto
              </span>
            )}
          </div>

          <div className="mt-2 space-y-1 text-sm text-zinc-400">
            <p className="flex items-center gap-2">
              <Mail size={14} className="text-zinc-500 shrink-0" />
              {profile.email}
            </p>
            {profile.phone && (
              <p className="flex items-center gap-2">
                <Phone size={14} className="text-zinc-500 shrink-0" />
                {profile.phone}
              </p>
            )}
            <p className="flex items-center gap-2">
              <Calendar size={14} className="text-zinc-500 shrink-0" />
              Mitglied seit {formatDate(profile.created_at)}
            </p>
          </div>
        </div>
      </div>

      {/* ── b) Loyalty Program ───────────────────────────────────── */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Crown size={18} className="text-brand-primary" />
          <h2 className="text-lg font-bold text-white">Treue-Programm</h2>
          {completedCycles > 0 && (
            <span className="ml-auto flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-brand-primary/20 text-brand-primary border border-brand-primary/30">
              <BadgeCheck size={12} />
              {completedCycles}× {rewardLabel()} erhalten
            </span>
          )}
        </div>

        {/* Progress bar */}
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-zinc-300 font-semibold">
            {currentCycle} / {LOYALTY_REQUIRED_ORDERS} Bestellungen
          </span>
          <span className="text-brand-primary font-semibold">{rewardLabel()}</span>
        </div>

        <div className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-primary rounded-full transition-all duration-700"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <p className="mt-3 text-sm text-zinc-400">
          {currentCycle === 0 && loyaltyCount === 0
            ? `Bestelle ${LOYALTY_REQUIRED_ORDERS}× mindestens ${LOYALTY_MIN_ORDER_VALUE.toFixed(0)} € und erhalte ${rewardLabel()} auf deine nächste Bestellung.`
            : currentCycle === 0
            ? `Du hast ${rewardLabel()} verdient! Profitiere davon bei deiner nächsten Bestellung.`
            : `Noch ${remaining} Bestellung${remaining !== 1 ? 'en' : ''} bis zu deinem ${rewardLabel()}. Mindestbestellwert: ${LOYALTY_MIN_ORDER_VALUE.toFixed(0)} €.`}
        </p>
      </div>

      {/* ── c) Adressen + Zahlungsmethoden ───────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Adressen */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin size={16} className="text-brand-primary" />
            <h2 className="text-base font-bold text-white">Lieferadressen</h2>
          </div>

          {addresses.length === 0 ? (
            <p className="text-sm text-zinc-500">Noch keine Adressen gespeichert.</p>
          ) : (
            <ul className="space-y-3">
              {addresses.map((addr) => (
                <li key={addr.id} className="text-sm text-zinc-300">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {addr.label && (
                        <p className="font-semibold text-white mb-0.5">{addr.label}</p>
                      )}
                      <p>{addr.street} {addr.house_number}</p>
                      <p>{addr.zip} {addr.city}</p>
                    </div>
                    {addr.is_default && (
                      <span className="text-xs shrink-0 px-1.5 py-0.5 rounded bg-brand-primary/20 text-brand-primary border border-brand-primary/30">
                        Standard
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Zahlungsmethoden */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard size={16} className="text-brand-primary" />
            <h2 className="text-base font-bold text-white">Zahlungsmethoden</h2>
          </div>

          <ul className="space-y-3 text-sm text-zinc-300">
            {[
              { icon: '💳', label: 'Kreditkarte', note: 'via Stripe — sicher & verschlüsselt' },
              { icon: '🅿️', label: 'PayPal', note: 'Schnell & einfach' },
              { icon: '💵', label: 'Barzahlung', note: 'Bei Lieferung oder Abholung' },
            ].map(({ icon, label, note }) => (
              <li key={label} className="flex items-center gap-3">
                <span className="text-lg w-7 text-center">{icon}</span>
                <div>
                  <p className="font-semibold text-white">{label}</p>
                  <p className="text-xs text-zinc-500">{note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── d) Letzte Bestellungen ────────────────────────────────── */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag size={16} className="text-brand-primary" />
            <h2 className="text-base font-bold text-white">Letzte Bestellungen</h2>
          </div>
          {orders.length > 0 && (
            <Link
              href="/bestellung"
              className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1"
            >
              Alle anzeigen <ArrowRight size={12} />
            </Link>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-zinc-500 text-sm mb-3">Noch keine Bestellungen aufgegeben.</p>
            <Link href="/" className="btn-primary inline-flex text-sm">
              Jetzt bestellen
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/tracking/${order.id}`}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-800 transition-colors group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <OrderStatusBadge status={order.status as OrderStatus} />
                      <span className="text-zinc-500 text-xs">
                        {order.type === 'delivery' ? '🛵 Lieferung' : '🏃 Abholung'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500">{formatDate(order.created_at)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-white">{formatPrice(order.total)}</p>
                    <p className="text-xs text-zinc-500">
                      {(order.items as unknown as { count: number }[])?.[0]?.count ?? 0} Artikel
                    </p>
                  </div>
                  <ArrowRight size={14} className="text-zinc-600 group-hover:text-white transition-colors" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

    </div>
  )
}
