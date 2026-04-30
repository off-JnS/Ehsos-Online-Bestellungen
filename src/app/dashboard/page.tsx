import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { formatPrice } from '@/lib/utils'
import type { OrderStatus } from '@/types'
import { ShoppingBag, TrendingUp, Clock, CheckCircle } from 'lucide-react'

export const revalidate = 30

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'restaurant') redirect('/')

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [
    { data: activeOrders },
    { data: todayOrders },
  ] = await Promise.all([
    supabase.from('orders').select('id, status').in('status', ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'ready_for_pickup', 'ready']),
    supabase.from('orders').select('total, status').gte('created_at', today.toISOString()),
  ])

  const todayRevenue = todayOrders?.filter(o => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total), 0) ?? 0
  const completedToday = todayOrders?.filter(o => o.status === 'delivered' || o.status === 'picked_up').length ?? 0
  const pendingCount = activeOrders?.filter(o => o.status === 'pending').length ?? 0

  const stats = [
    { label: 'Aktive Bestellungen', value: activeOrders?.length ?? 0, icon: ShoppingBag, color: 'text-brand-primary' },
    { label: 'Ausstehend', value: pendingCount, icon: Clock, color: 'text-yellow-400' },
    { label: 'Heute abgeschlossen', value: completedToday, icon: CheckCircle, color: 'text-green-400' },
    { label: 'Heutiger Umsatz', value: formatPrice(todayRevenue), icon: TrendingUp, color: 'text-blue-400' },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-white">Dashboard</h1>
        <p className="text-zinc-400 mt-1">
          {new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-zinc-400 text-sm">{label}</span>
              <Icon size={18} className={color} />
            </div>
            <p className="text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* Schnellzugriff */}
      <div className="card p-6">
        <h2 className="font-semibold text-white mb-4">Schnellzugriff</h2>
        <div className="grid grid-cols-2 gap-3">
          <a href="/dashboard/bestellungen" className="btn-primary text-center py-3">
            Bestellungen verwalten
          </a>
          <a href="/dashboard/menue" className="btn-secondary text-center py-3">
            Menü bearbeiten
          </a>
        </div>
      </div>
    </div>
  )
}
