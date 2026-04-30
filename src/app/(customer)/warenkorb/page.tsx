'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/store/cart'
import { formatPrice } from '@/lib/utils'
import { Trash2, Minus, Plus, ArrowRight, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, MIN_ORDER_VALUE, MENU_DISCOUNT } from '@/types'

export default function WarenkorbPage() {
  const { items, updateQuantity, removeItem, orderType, setOrderType, subtotal, deliveryFee, total, setMenuForAllEligible } =
    useCartStore()
  const [showMenuModal, setShowMenuModal] = useState(false)
  const router = useRouter()
  const sub = subtotal()
  const fee = deliveryFee()
  const tot = total()

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <ShoppingCart size={64} className="mx-auto text-zinc-700 mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Dein Warenkorb ist leer</h1>
        <p className="text-zinc-400 mb-6">Füge Artikel aus dem Menü hinzu.</p>
        <Link href="/" className="btn-primary inline-flex items-center gap-2">
          Zum Menü
        </Link>
      </div>
    )
  }

  const canOrder = sub >= MIN_ORDER_VALUE

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-black text-white mb-8">Warenkorb</h1>

      <div className="space-y-6">
        {/* Bestell-Typ */}
        <div className="card p-6">
          <h2 className="font-semibold text-white mb-4">Bestellart</h2>
          <div className="grid grid-cols-2 gap-3">
            {(['delivery', 'pickup'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setOrderType(type)}
                className={`py-3 rounded-xl border font-semibold text-sm transition-all ${
                  orderType === type
                    ? 'border-brand-primary bg-brand-primary/10 text-brand-primary'
                    : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                }`}>
                {type === 'delivery' ? '🛵 Lieferung' : '🏃 Abholung'}
              </button>
            ))}
          </div>
          {orderType === 'delivery' && (
            <p className="text-zinc-500 text-sm mt-3">
              {sub >= FREE_DELIVERY_THRESHOLD
                ? '✅ Gratis Lieferung!'
                : `Noch ${formatPrice(FREE_DELIVERY_THRESHOLD - sub)} bis zur gratis Lieferung`}
            </p>
          )}
        </div>

        {/* Artikel */}
        <div className="card divide-y divide-zinc-800">
          {items.map((ci) => {
              const unitPrice = ci.isMenu ? ci.menu_item.price * (1 - MENU_DISCOUNT) : ci.menu_item.price
              return (
                <div key={ci.menu_item.id} className="flex items-center gap-4 p-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{ci.menu_item.name}</p>
                    <p className="text-brand-primary text-sm">
                      {formatPrice(unitPrice)} {ci.isMenu && <span className="text-zinc-400 text-xs ml-2">(als Menü)</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(ci.menu_item.id, ci.quantity - 1)}
                      className="w-7 h-7 rounded-lg bg-brand-surface hover:bg-brand-surfaceLight flex items-center justify-center transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-6 text-center font-semibold text-white text-sm">
                      {ci.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(ci.menu_item.id, ci.quantity + 1)}
                      className="w-7 h-7 rounded-lg bg-brand-primary hover:bg-brand-primaryDark flex items-center justify-center transition-colors"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <p className="w-20 text-right font-semibold text-white text-sm">
                    {formatPrice(unitPrice * ci.quantity)}
                  </p>
                  <button
                    onClick={() => removeItem(ci.menu_item.id)}
                    className="text-zinc-500 hover:text-brand-primary transition-colors ml-1"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )
            })}
        </div>

        {/* Zusammenfassung */}
        <div className="card p-6 space-y-3">
          <div className="flex justify-between text-zinc-400 text-sm">
            <span>Zwischensumme</span>
            <span>{formatPrice(sub)}</span>
          </div>
          {orderType === 'delivery' && (
            <div className="flex justify-between text-zinc-400 text-sm">
              <span>Liefergebühr</span>
              <span>{fee === 0 ? 'Gratis' : formatPrice(DELIVERY_FEE)}</span>
            </div>
          )}
          <div className="border-t border-zinc-800 pt-3 flex justify-between font-bold text-white text-lg">
            <span>Gesamt</span>
            <span>{formatPrice(tot)}</span>
          </div>
        </div>

        {!canOrder && (
          <p className="text-center text-zinc-500 text-sm">
            Mindestbestellwert: {formatPrice(MIN_ORDER_VALUE)} (noch{' '}
            {formatPrice(MIN_ORDER_VALUE - sub)} fehlen)
          </p>
        )}

        <button
          onClick={() => {
            if (!canOrder) return
            const ELIGIBLE = ['cat-1', 'cat-2', 'cat-3']
            const hasUnconverted = items.some((it) => ELIGIBLE.includes(it.menu_item.category_id) && !it.isMenu)
            if (hasUnconverted) return setShowMenuModal(true)
            router.push('/checkout')
          }}
          className={`btn-primary w-full text-center flex items-center justify-center gap-2 ${
            !canOrder ? 'opacity-50 pointer-events-none' : ''
          }`}
        >
          Zur Kasse
          <ArrowRight size={16} />
        </button>

        {showMenuModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/60" onClick={() => setShowMenuModal(false)} />
            <div className="bg-zinc-900 rounded-lg p-6 z-10 w-full max-w-md">
              <h3 className="text-lg font-semibold text-white mb-2">Als Menü bestellen?</h3>
              <p className="text-zinc-400 text-sm mb-4">Möchten Sie Ihre Bestellung als Menü zusammenstellen? Sie erhalten {Math.round(MENU_DISCOUNT * 100)}% Rabatt auf die Zwischensumme.</p>

                <div className="mb-4 text-sm text-zinc-300">
                <div className="flex justify-between"><span>Zwischensumme</span><span>{formatPrice(sub)}</span></div>
                {(() => {
                  const ELIGIBLE = ['cat-1', 'cat-2', 'cat-3']
                  const discountEligible = items.reduce((acc, it) => {
                    if (!ELIGIBLE.includes(it.menu_item.category_id)) return acc
                    if (it.isMenu) return acc
                    return acc + it.menu_item.price * it.quantity * MENU_DISCOUNT
                  }, 0)
                  const newSub = sub - discountEligible
                  return (
                    <>
                      <div className="flex justify-between"><span>Neue Zwischensumme</span><span>{formatPrice(newSub)}</span></div>
                      <div className="flex justify-between"><span>Liefergebühr</span><span>{fee === 0 ? 'Gratis' : formatPrice(DELIVERY_FEE)}</span></div>
                      <div className="border-t border-zinc-800 pt-3 flex justify-between font-bold text-white"><span>Gesamt</span><span>{formatPrice(newSub + fee)}</span></div>
                    </>
                  )
                })()}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setMenuForAllEligible(true)
                    setShowMenuModal(false)
                    router.push('/checkout')
                  }}
                  className="btn-primary flex-1"
                >
                  Ja, als Menü
                </button>
                <button
                  onClick={() => {
                    setShowMenuModal(false)
                    router.push('/checkout')
                  }}
                  className="btn flex-1"
                >
                  Weiter ohne Menü
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
