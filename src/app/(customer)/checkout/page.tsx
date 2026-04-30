'use client'

import { useState, useEffect } from 'react'
import { useCartStore } from '@/store/cart'
import { createClient } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import type { Address } from '@/types'
import { MapPin, Plus } from 'lucide-react'

export default function CheckoutPage() {
  const router = useRouter()
  const { items, orderType, notes, setNotes, selectedAddressId, setSelectedAddressId, subtotal, deliveryFee, total, clearCart } = useCartStore()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'paypal' | 'cash'>('card')
  const [loading, setLoading] = useState(false)
  const [showNewAddress, setShowNewAddress] = useState(false)
  const [newAddress, setNewAddress] = useState({ street: '', house_number: '', city: '', zip: '' })

  useEffect(() => {
    if (items.length === 0) router.replace('/warenkorb')
    const supabase = createClient()
    supabase
      .from('addresses')
      .select('*')
      .order('is_default', { ascending: false })
      .then(({ data }) => {
        setAddresses(data ?? [])
        const def = data?.find((a) => a.is_default)
        if (def) setSelectedAddressId(def.id)
      })
  }, [items.length, router, setSelectedAddressId])

  const saveAddress = async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data, error } = await supabase
      .from('addresses')
      .insert({ ...newAddress, user_id: user.id, is_default: addresses.length === 0 })
      .select()
      .single()
    if (error) { toast.error('Adresse konnte nicht gespeichert werden.'); return }
    setAddresses((prev) => [...prev, data])
    setSelectedAddressId(data.id)
    setShowNewAddress(false)
    setNewAddress({ street: '', house_number: '', city: '', zip: '' })
  }

  const handleOrder = async () => {
    if (orderType === 'delivery' && !selectedAddressId) {
      toast.error('Bitte wähle eine Lieferadresse.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    // Bestellung erstellen
    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        address_id: orderType === 'delivery' ? selectedAddressId : null,
        type: orderType,
        status: 'pending',
        payment_method: paymentMethod,
        payment_status: paymentMethod === 'cash' ? 'pending' : 'pending',
        subtotal: subtotal(),
        delivery_fee: deliveryFee(),
        total: total(),
        notes: notes || null,
      })
      .select()
      .single()

    if (error || !order) {
      toast.error('Bestellung konnte nicht erstellt werden.')
      setLoading(false)
      return
    }

    // Positionen einfügen
    await supabase.from('order_items').insert(
      items.map((item) => ({
        order_id: order.id,
        menu_item_id: item.menu_item.id,
        name_at_order: item.menu_item.name,
        quantity: item.quantity,
        price_at_order: item.menu_item.price,
      }))
    )

    // Bei Karte → Stripe-Session
    if (paymentMethod === 'card') {
      const res = await fetch('/api/checkout/stripe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id }),
      })
      const { url, error: stripeError } = await res.json()
      if (stripeError) { toast.error(stripeError); setLoading(false); return }
      clearCart()
      window.location.href = url
      return
    }

    if (paymentMethod === 'paypal') {
      const res = await fetch('/api/checkout/paypal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id }),
      })
      const { approvalUrl, error: ppError } = await res.json()
      if (ppError) { toast.error(ppError); setLoading(false); return }
      clearCart()
      window.location.href = approvalUrl
      return
    }

    // Bar
    clearCart()
    toast.success('Bestellung aufgegeben!')
    router.push(`/tracking/${order.id}`)
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-black text-white mb-8">Kasse</h1>

      <div className="space-y-6">
        {/* Lieferadresse */}
        {orderType === 'delivery' && (
          <div className="card p-6">
            <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
              <MapPin size={16} className="text-brand-primary" /> Lieferadresse
            </h2>
            <div className="space-y-3">
              {addresses.map((addr) => (
                <label key={addr.id} className="flex items-start gap-3 cursor-pointer group">
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddressId === addr.id}
                    onChange={() => setSelectedAddressId(addr.id)}
                    className="mt-1 accent-red-500"
                  />
                  <div className={`flex-1 p-3 rounded-xl border transition-colors ${selectedAddressId === addr.id ? 'border-brand-primary bg-brand-primary/5' : 'border-zinc-700 group-hover:border-zinc-600'}`}>
                    <p className="text-white text-sm font-medium">
                      {addr.street} {addr.house_number}
                    </p>
                    <p className="text-zinc-400 text-sm">
                      {addr.zip} {addr.city}
                    </p>
                  </div>
                </label>
              ))}
              <button onClick={() => setShowNewAddress(!showNewAddress)} className="flex items-center gap-1.5 text-brand-primary hover:text-brand-primaryDark text-sm font-medium">
                <Plus size={14} /> Neue Adresse
              </button>
              {showNewAddress && (
                <div className="space-y-3 border border-zinc-700 rounded-xl p-4">
                  <div className="grid grid-cols-3 gap-2">
                    <input className="input col-span-2" placeholder="Straße" value={newAddress.street} onChange={(e) => setNewAddress(p => ({...p, street: e.target.value}))} />
                    <input className="input" placeholder="Nr." value={newAddress.house_number} onChange={(e) => setNewAddress(p => ({...p, house_number: e.target.value}))} />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input className="input" placeholder="PLZ" value={newAddress.zip} onChange={(e) => setNewAddress(p => ({...p, zip: e.target.value}))} />
                    <input className="input col-span-2" placeholder="Stadt" value={newAddress.city} onChange={(e) => setNewAddress(p => ({...p, city: e.target.value}))} />
                  </div>
                  <button onClick={saveAddress} className="btn-secondary w-full text-sm py-2">Speichern</button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Zahlungsart */}
        <div className="card p-6">
          <h2 className="font-semibold text-white mb-4">Zahlungsart</h2>
          <div className="grid grid-cols-3 gap-3">
            {([
              { id: 'card', label: '💳 Karte', desc: 'Stripe' },
              { id: 'paypal', label: '🅿️ PayPal', desc: 'PayPal' },
              { id: 'cash', label: '💵 Bar', desc: 'Bei Lieferung' },
            ] as const).map((p) => (
              <button key={p.id} onClick={() => setPaymentMethod(p.id)}
                className={`py-3 px-2 rounded-xl border text-sm font-semibold transition-all ${paymentMethod === p.id ? 'border-brand-primary bg-brand-primary/10 text-brand-primary' : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'}`}>
                <p>{p.label}</p>
                <p className="text-xs font-normal mt-0.5 opacity-70">{p.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Anmerkungen */}
        <div className="card p-6">
          <label className="block font-semibold text-white mb-3">Anmerkungen <span className="text-zinc-600 font-normal">(optional)</span></label>
          <textarea className="input resize-none h-20" placeholder="Allergien, Sonderwünsche..." value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        {/* Zusammenfassung */}
        <div className="card p-6 space-y-3">
          {items.map(({ menu_item, quantity }) => (
            <div key={menu_item.id} className="flex justify-between text-sm text-zinc-400">
              <span>{quantity}× {menu_item.name}</span>
              <span>{formatPrice(menu_item.price * quantity)}</span>
            </div>
          ))}
          <div className="border-t border-zinc-800 pt-3 space-y-2">
            <div className="flex justify-between text-zinc-400 text-sm">
              <span>Liefergebühr</span>
              <span>{deliveryFee() === 0 ? 'Gratis' : formatPrice(deliveryFee())}</span>
            </div>
            <div className="flex justify-between font-bold text-white text-lg">
              <span>Gesamt</span>
              <span>{formatPrice(total())}</span>
            </div>
          </div>
        </div>

        <button onClick={handleOrder} disabled={loading} className="btn-primary w-full text-base">
          {loading ? 'Wird bearbeitet...' : `Jetzt bestellen – ${formatPrice(total())}`}
        </button>

        {/* Demo-Modus: Zahlung überspringen */}
        <div className="pt-2">
          <p className="text-center text-zinc-600 text-xs mb-2 uppercase tracking-wider">Demo-Modus</p>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('ehsos-demo', 'true')
              localStorage.setItem('ehsos-demo-order', JSON.stringify({
                id: 'demo',
                type: orderType,
                status: 'confirmed',
                items: items.map((i) => ({ name: i.menu_item.name, quantity: i.quantity, price: i.menu_item.price })),
                subtotal: subtotal(),
                delivery_fee: deliveryFee(),
                total: total(),
                created_at: new Date().toISOString(),
              }))
              clearCart()
              router.push('/tracking/demo')
            }}
            className="w-full py-2.5 rounded-xl border border-dashed border-zinc-600 text-zinc-400 hover:border-brand-primary hover:text-brand-primary text-sm font-medium transition-colors"
          >
            🎭 Zahlung überspringen – Demo-Tracking anzeigen
          </button>
        </div>
      </div>
    </div>
  )
}
