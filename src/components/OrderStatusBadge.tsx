import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types'
import { cn } from '@/lib/utils'

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  confirmed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  preparing: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  ready: 'bg-green-500/20 text-green-400 border-green-500/30',
  out_for_delivery: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  ready_for_pickup: 'bg-green-500/20 text-green-400 border-green-500/30',
  delivered: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  picked_up: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
}

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        'badge border',
        STATUS_COLORS[status]
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  )
}
