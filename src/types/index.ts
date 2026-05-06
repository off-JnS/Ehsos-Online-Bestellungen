export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'ready_for_pickup'
  | 'delivered'
  | 'picked_up'
  | 'cancelled'

export type OrderType = 'delivery' | 'pickup'
export type PaymentMethod = 'card' | 'paypal' | 'cash'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'

export interface User {
  id: string
  email: string
  name: string
  phone?: string
  role: 'customer' | 'restaurant'
  created_at: string
}

export interface Address {
  id: string
  user_id: string
  label?: string
  street: string
  house_number: string
  city: string
  zip: string
  is_default: boolean
}

export interface MenuCategory {
  id: string
  name: string
  sort_order: number
  items?: MenuItem[]
}

export interface MenuItem {
  id: string
  category_id: string
  name: string
  description?: string
  price: number
  image_url?: string
  is_available: boolean
  allergens?: string[]
}

export interface CartItem {
  menu_item: MenuItem
  quantity: number
  isMenu?: boolean
}

export interface Order {
  id: string
  user_id: string
  address_id?: string
  address?: Address
  user?: User
  type: OrderType
  status: OrderStatus
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  stripe_payment_intent_id?: string
  paypal_order_id?: string
  subtotal: number
  delivery_fee: number
  total: number
  notes?: string
  estimated_time?: number
  created_at: string
  items?: OrderItem[]
  status_history?: OrderStatusHistory[]
}

export interface OrderItem {
  id: string
  order_id: string
  menu_item_id: string
  menu_item?: MenuItem
  quantity: number
  price_at_order: number
  name_at_order: string
}

export interface OrderStatusHistory {
  id: string
  order_id: string
  status: OrderStatus
  note?: string
  changed_at: string
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Ausstehend',
  confirmed: 'Bestätigt',
  preparing: 'In Zubereitung',
  ready: 'Fertig',
  out_for_delivery: 'Unterwegs',
  ready_for_pickup: 'Abholbereit',
  delivered: 'Geliefert',
  picked_up: 'Abgeholt',
  cancelled: 'Storniert',
}

export const DELIVERY_FEE = 2.99
export const FREE_DELIVERY_THRESHOLD = 25.0
export const MIN_ORDER_VALUE = 8.0
export const MENU_DISCOUNT = 0.15

// ----------------------------------------------------------------
// Treue-Programm – Konfigurationsvariablen (X, Y, Z)
// ----------------------------------------------------------------
/** X: Anzahl qualifizierender Bestellungen bis zum nächsten Rabatt */
export const LOYALTY_REQUIRED_ORDERS = 10
/** Y: Mindestbestellwert (€) damit eine Bestellung zählt */
export const LOYALTY_MIN_ORDER_VALUE = 10.0
/** Z: Rabattwert */
export const LOYALTY_DISCOUNT = 10
/** Rabatttyp: 'percent' = Z %, 'euro' = Z € */
export const LOYALTY_DISCOUNT_TYPE: 'percent' | 'euro' = 'percent'
