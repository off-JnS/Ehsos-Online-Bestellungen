import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { formatDate, formatPrice } from '@/lib/utils'
import OrderStatusBadge from '@/components/OrderStatusBadge'
import Link from 'next/link'
import type { Order, OrderStatus } from '@/types'
import { ArrowRight } from 'lucide-react'

export default async function BestellungPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: orders } = await supabase
    .from('orders')
    .select('*, items:order_items(count)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-black text-white mb-8">Meine Bestellungen</h1>

      {!orders?.length ? (
        <div className="text-center py-20">
          <p className="text-5xl mb-4">🍔</p>
          <p className="text-zinc-400 mb-4">Noch keine Bestellungen aufgegeben.</p>
          <Link href="/" className="btn-primary inline-flex">Jetzt bestellen</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {(orders as Order[]).map((order) => (
            <Link
              key={order.id}
              href={`/tracking/${order.id}`}
              className="card p-5 flex items-center gap-4 hover:border-zinc-700 transition-colors group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <OrderStatusBadge status={order.status as OrderStatus} />
                  <span className="text-zinc-600 text-xs">
                    {order.type === 'delivery' ? '🛵 Lieferung' : '🏃 Abholung'}
                  </span>
                </div>
                <p className="text-zinc-400 text-sm">{formatDate(order.created_at)}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-white">{formatPrice(order.total)}</p>
                <p className="text-zinc-500 text-sm">
                  {(order.items as unknown as { count: number }[])?.[0]?.count ?? 0} Artikel
                </p>
              </div>
              <ArrowRight size={16} className="text-zinc-600 group-hover:text-white transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
