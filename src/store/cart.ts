import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem, MenuItem, OrderType } from '@/types'
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, MENU_DISCOUNT } from '@/types'

interface CartStore {
  items: CartItem[]
  orderType: OrderType
  notes: string
  selectedAddressId: string | null

  // transient prompt for showing a global "Als Menü" modal
  promptItem: MenuItem | null

  addItem: (item: MenuItem) => void
  removeItem: (itemId: string) => void
  updateQuantity: (itemId: string, quantity: number) => void
  clearCart: () => void
  setOrderType: (type: OrderType) => void
  setNotes: (notes: string) => void
  setSelectedAddressId: (id: string | null) => void

  // per-item menu flags
  setItemMenuFlag: (itemId: string, v: boolean) => void
  setMenuForAllEligible: (v: boolean) => void

  setPromptItem: (item: MenuItem | null) => void

  subtotal: () => number
  deliveryFee: () => number
  total: () => number
  itemCount: () => number
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      orderType: 'delivery',
      notes: '',
      selectedAddressId: null,
      promptItem: null,

      addItem: (item) => {
        set((state) => {
          const existing = state.items.find((i) => i.menu_item.id === item.id)
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.menu_item.id === item.id
                  ? { ...i, quantity: i.quantity + 1 }
                  : i
              ),
            }
          }
          return {
            items: [...state.items, { menu_item: item, quantity: 1, isMenu: false }],
          }
        })
      },

      removeItem: (itemId) => {
        set((state) => {
          const items = state.items.filter((i) => i.menu_item.id !== itemId)
          return {
            items,
          }
        })
      },

      updateQuantity: (itemId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(itemId)
          return
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.menu_item.id === itemId ? { ...i, quantity } : i
          ),
        }))
      },

      clearCart: () => set({ items: [], notes: '', selectedAddressId: null }),

      setOrderType: (type) => set({ orderType: type }),
      setNotes: (notes) => set({ notes }),
      setSelectedAddressId: (id) => set({ selectedAddressId: id }),

      setItemMenuFlag: (itemId, v) =>
        set((state) => ({
          items: state.items.map((i) => (i.menu_item.id === itemId ? { ...i, isMenu: v } : i)),
        })),

      setMenuForAllEligible: (v) =>
        set((state) => {
          const ELIGIBLE_CATEGORIES = ['cat-1', 'cat-2', 'cat-3']
          return {
            items: state.items.map((i) =>
              ELIGIBLE_CATEGORIES.includes(i.menu_item.category_id) ? { ...i, isMenu: v } : i
            ),
          }
        }),

      setPromptItem: (item: MenuItem | null) => set({ promptItem: item }),

      subtotal: () =>
        get().items.reduce(
          (sum, item) => sum + item.menu_item.price * item.quantity,
          0
        ),

      deliveryFee: () => {
        if (get().orderType === 'pickup') return 0
        return get().subtotal() >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE
      },

      total: () => {
        const base = get().subtotal()
        const discount = get().items.reduce(
          (sum, item) => sum + (item.isMenu ? item.menu_item.price * item.quantity * MENU_DISCOUNT : 0),
          0
        )
        return base - discount + get().deliveryFee()
      },

      itemCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    {
      name: 'ehsos-cart',
      // persist only the essential parts of the cart; exclude transient UI state
      partialize: (state) => ({
        items: state.items,
        orderType: state.orderType,
        notes: state.notes,
        selectedAddressId: state.selectedAddressId,
      }),
    }
  )
)
