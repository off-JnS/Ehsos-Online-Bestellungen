'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDate, formatPrice } from '@/lib/utils'
import OrderStatusBadge from '@/components/OrderStatusBadge'
import type { Order, OrderStatus } from '@/types'
import { ORDER_STATUS_LABELS } from '@/types'
import { ChevronDown, User, MapPin, RefreshCw } from 'lucide-react'

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'out_for_delivery',
  out_for_delivery: 'delivered',
  ready_for_pickup: 'picked_up',
}

const PICKUP_NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready_for_pickup',
  ready_for_pickup: 'picked_up',
}

export default function BestellungenPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'active' | 'all'>('active')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)

  const fetchOrders = async () => {
    const supabase = createClient()
    let query = supabase
      .from('orders')
      .select('*, items:order_items(*, menu_item:menu_items(name)), address:addresses(*), user:profiles(name, phone)')
      .order('created_at', { ascending: false })

    if (filter === 'active') {
      query = query.in('status', ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'ready_for_pickup'])
    }

    const { data } = await query.limit(50)
    setOrders((data as Order[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    fetchOrders()
    const supabase = createClient()
    const channel = supabase
      .channel('dashboard-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => fetchOrders())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  const updateStatus = async (order: Order, status: OrderStatus) => {
    setUpdating(order.id)
    const supabase = createClient()
    await supabase.from('orders').update({ status }).eq('id', order.id)
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)))
    setUpdating(null)
  }

  const cancelOrder = async (orderId: string) => {
    if (!confirm('Bestellung wirklich stornieren?')) return
    const supabase = createClient()
    await supabase.from('orders').update({ status: 'cancelled' }).eq('id', orderId)
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)))
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-black text-white">Bestellungen</h1>
        <div className="flex items-center gap-3">
              <div className="flex rounded-xl overflow-hidden border border-zinc-700">
            {(['active', 'all'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${filter === f ? 'bg-brand-primary text-white' : 'text-zinc-400 hover:text-white'}`}>
                {f === 'active' ? 'Aktiv' : 'Alle'}
              </button>
            ))}
          </div>
          <button onClick={fetchOrders} className="p-2 rounded-xl bg-brand-surface hover:bg-zinc-600 transition-colors">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-5xl mb-4">✅</p>
          <p className="text-zinc-400">Keine aktiven Bestellungen.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const nextMap = order.type === 'pickup' ? PICKUP_NEXT : NEXT_STATUS
            const nextStatus = nextMap[order.status as OrderStatus]
            const isExpanded = expanded === order.id

            return (
              <div key={order.id} className="card overflow-hidden">
                {/* Header */}
                <button
                  onClick={() => setExpanded(isExpanded ? null : order.id)}
                  className="w-full flex items-center gap-4 p-5 text-left hover:bg-white/5 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <OrderStatusBadge status={order.status as OrderStatus} />
                      <span className="text-zinc-500 text-xs">{order.type === 'delivery' ? '🛵 Lieferung' : '🏃 Abholung'}</span>
                      {order.status === 'pending' && (
                        <span className="badge bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 animate-pulse-slow">
                          ● Neu
                        </span>
                      )}
                    </div>
                    <p className="text-zinc-400 text-sm">{formatDate(order.created_at)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-white">{formatPrice(order.total)}</p>
                    <p className="text-zinc-500 text-xs">{order.payment_method === 'cash' ? 'Bar' : order.payment_method}</p>
                  </div>
                  <ChevronDown size={16} className={`text-zinc-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </button>

                {/* Details */}
                {isExpanded && (
                  <div className="border-t border-zinc-800 p-5 space-y-4">
                    {/* Kunde */}
                    <div className="flex gap-6 flex-wrap">
                      <div className="flex items-center gap-2 text-sm text-zinc-400">
                        <User size={14} />
                        <span>{(order.user as unknown as { name: string })?.name ?? 'Unbekannt'}</span>
                        {(order.user as unknown as { phone?: string })?.phone && (
                          <a href={`tel:${(order.user as unknown as { phone: string }).phone}`} className="text-brand-primary hover:underline">
                            {(order.user as unknown as { phone: string }).phone}
                          </a>
                        )}
                      </div>
                      {order.address && (
                        <div className="flex items-center gap-2 text-sm text-zinc-400">
                          <MapPin size={14} />
                          <span>{(order.address as unknown as { street: string; house_number: string; zip: string; city: string }).street} {(order.address as unknown as { house_number: string }).house_number}, {(order.address as unknown as { zip: string }).zip} {(order.address as unknown as { city: string }).city}</span>
                        </div>
                      )}
                    </div>

                    {/* Artikel */}
                    <div className="space-y-1">
                      {order.items?.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span className="text-zinc-300">{item.quantity}× {item.name_at_order}</span>
                          <span className="text-zinc-400">{formatPrice(item.price_at_order * item.quantity)}</span>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-4 py-2 text-sm text-yellow-300">
                        💬 {order.notes}
                      </div>
                    )}

                    {/* Aktionen */}
                    <div className="flex gap-3 pt-2 flex-wrap">
                      {nextStatus && order.status !== 'cancelled' && (
                        <button
                          onClick={() => updateStatus(order, nextStatus)}
                          disabled={updating === order.id}
                          className="btn-primary py-2 px-4 text-sm"
                        >
                          {updating === order.id ? '...' : `→ ${ORDER_STATUS_LABELS[nextStatus]}`}
                        </button>
                      )}
                      {order.status !== 'cancelled' && order.status !== 'delivered' && order.status !== 'picked_up' && (
                        <button
                          onClick={() => cancelOrder(order.id)}
                          className="btn-secondary py-2 px-4 text-sm text-brand-primary hover:text-brand-primaryDark"
                        >
                          Stornieren
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
