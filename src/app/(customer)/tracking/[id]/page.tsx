'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDate, formatPrice } from '@/lib/utils'
import OrderStatusBadge from '@/components/OrderStatusBadge'
import type { Order, OrderStatus, OrderStatusHistory } from '@/types'
import { ORDER_STATUS_LABELS } from '@/types'
import { CheckCircle2, Circle, Clock } from 'lucide-react'
import Link from 'next/link'

const DELIVERY_STEPS: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered']
const PICKUP_STEPS: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'picked_up']

// ─── Demo-Modus ────────────────────────────────────────────────────────────────
function DemoTrackingPage() {
  const STEPS: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered']
  const [stepIndex, setStepIndex] = useState(0)
  const [demoOrder, setDemoOrder] = useState<{
    type: string
    items: { name: string; quantity: number; price: number }[]
    total: number
    created_at: string
  } | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ehsos-demo-order')
      if (raw) setDemoOrder(JSON.parse(raw))
    } catch {}
  }, [])

  // Auto-advance every 3 seconds
  useEffect(() => {
    if (stepIndex >= STEPS.length - 1) return
    const t = setTimeout(() => setStepIndex((i) => i + 1), 3000)
    return () => clearTimeout(t)
  }, [stepIndex, STEPS.length])

  const currentStatus = STEPS[stepIndex]

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      {/* Demo-Banner */}
      <div className="mb-6 px-4 py-3 rounded-xl bg-brand-primary/10 border border-brand-primary/30 text-brand-primary text-sm font-medium flex items-center gap-2">
        🎭 <span>Demo-Modus – Status wird automatisch durchlaufen</span>
      </div>

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-white">Bestellung verfolgen</h1>
          <p className="text-zinc-500 text-sm mt-1">Demo-Bestellung</p>
        </div>
        <OrderStatusBadge status={currentStatus} />
      </div>

      {/* Fortschrittsbalken */}
      <div className="card p-6 mb-6">
        <div className="flex justify-between relative">
            <div className="absolute top-4 left-8 right-8 h-0.5 bg-zinc-800">
            <div
              className="h-full bg-brand-primary transition-all duration-700"
              style={{ width: `${(stepIndex / (STEPS.length - 1)) * 100}%` }}
            />
          </div>
          {STEPS.map((step, i) => {
            const done = stepIndex >= i
            const active = stepIndex === i
            return (
              <div key={step} className="flex flex-col items-center gap-1 z-10">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${done ? 'bg-brand-primary text-white' : 'bg-zinc-800 text-zinc-600'} ${active ? 'ring-2 ring-brand-primary ring-offset-2 ring-offset-brand-dark' : ''}`}>
                  {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                </div>
                <span className={`text-xs text-center max-w-[60px] leading-tight ${done ? 'text-white' : 'text-zinc-600'}`}>
                  {ORDER_STATUS_LABELS[step]}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Bestelldetails */}
      {demoOrder && (
        <div className="card p-6 mb-6">
          <h2 className="font-semibold text-white mb-4">Deine Bestellung</h2>
          <div className="space-y-2">
            {demoOrder.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-zinc-400">{item.quantity}× {item.name}</span>
                <span className="text-white">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="border-t border-zinc-800 pt-2 flex justify-between font-bold text-white">
              <span>Gesamt</span>
              <span>{formatPrice(demoOrder.total)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Statusverlauf */}
      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
          <Clock size={16} className="text-brand-primary" /> Statusverlauf
        </h2>
        <div className="space-y-3">
          {STEPS.slice(0, stepIndex + 1).map((step, i) => (
            <div key={step} className="flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-brand-primary mt-1.5 shrink-0" />
              <div>
                <p className="text-white text-sm font-medium">{ORDER_STATUS_LABELS[step]}</p>
                <p className="text-zinc-500 text-xs">vor {(stepIndex - i) * 3} Sekunden</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Link href="/" className="btn-secondary w-full text-center block">
        ← Zurück zur Startseite
      </Link>
    </div>
  )
}

// ─── Echte Bestellverfolgung ───────────────────────────────────────────────────
function RealTrackingPage({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [history, setHistory] = useState<OrderStatusHistory[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    const fetchOrder = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, items:order_items(*, menu_item:menu_items(name)), address:addresses(*)')
        .eq('id', id)
        .single()
      setOrder(data as Order)

      const { data: hist } = await supabase
        .from('order_status_history')
        .select('*')
        .eq('order_id', id)
        .order('changed_at')
      setHistory((hist as OrderStatusHistory[]) ?? [])
      setLoading(false)
    }

    fetchOrder()

    const channel = supabase
      .channel(`order-${id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `id=eq.${id}`,
      }, (payload) => {
        setOrder((prev) => prev ? { ...prev, ...payload.new } : null)
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'order_status_history',
        filter: `order_id=eq.${id}`,
      }, (payload) => {
        setHistory((prev) => [...prev, payload.new as OrderStatusHistory])
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [id])

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-zinc-400 mt-4">Bestellung wird geladen...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-zinc-400">Bestellung nicht gefunden.</p>
      </div>
    )
  }

  const steps = order.type === 'delivery' ? DELIVERY_STEPS : PICKUP_STEPS
  const currentIndex = steps.indexOf(order.status as OrderStatus)

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-white">Bestellung verfolgen</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Aufgegeben am {formatDate(order.created_at)}
          </p>
        </div>
        <OrderStatusBadge status={order.status as OrderStatus} />
      </div>

      {order.status !== 'cancelled' && (
        <div className="card p-6 mb-6">
          <div className="flex justify-between relative">
              <div className="absolute top-4 left-8 right-8 h-0.5 bg-zinc-800">
              <div
                className="h-full bg-brand-primary transition-all duration-700"
                style={{
                  width: currentIndex < 0 ? '0%' : `${(currentIndex / (steps.length - 1)) * 100}%`,
                }}
              />
            </div>
            {steps.map((step, i) => {
              const done = currentIndex >= i
              const active = currentIndex === i
              return (
                <div key={step} className="flex flex-col items-center gap-1 z-10">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${done ? 'bg-brand-primary text-white' : 'bg-zinc-800 text-zinc-600'} ${active ? 'ring-2 ring-brand-primary ring-offset-2 ring-offset-brand-dark' : ''}`}>
                    {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                  </div>
                  <span className={`text-xs text-center max-w-[60px] leading-tight ${done ? 'text-white' : 'text-zinc-600'}`}>
                    {ORDER_STATUS_LABELS[step]}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-white mb-4">Deine Bestellung</h2>
        <div className="space-y-2">
          {order.items?.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-zinc-400">
                {item.quantity}\u00d7 {item.name_at_order}
              </span>
              <span className="text-white">{formatPrice(item.price_at_order * item.quantity)}</span>
            </div>
          ))}
          <div className="border-t border-zinc-800 pt-2 flex justify-between font-bold text-white">
            <span>Gesamt</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="card p-6">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
            <Clock size={16} className="text-brand-primary" /> Statusverlauf
          </h2>
          <div className="space-y-3">
            {history.map((h) => (
              <div key={h.id} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-brand-primary mt-1.5 shrink-0" />
                <div>
                  <p className="text-white text-sm font-medium">
                    {ORDER_STATUS_LABELS[h.status as OrderStatus]}
                  </p>
                  <p className="text-zinc-500 text-xs">{formatDate(h.changed_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Router ────────────────────────────────────────────────────────────────────
export default function TrackingPage({ params }: { params: { id: string } }) {
  if (params.id === 'demo') return <DemoTrackingPage />
  return <RealTrackingPage id={params.id} />
}
