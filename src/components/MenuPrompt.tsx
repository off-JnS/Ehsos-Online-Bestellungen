'use client'

import { useEffect } from 'react'
import { useCartStore } from '@/store/cart'
import { formatPrice } from '@/lib/utils'
import { MENU_DISCOUNT } from '@/types'

export default function MenuPrompt() {
  const { promptItem, setPromptItem, setItemMenuFlag } = useCartStore()

  if (!promptItem) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={() => setPromptItem(null)} />
      <div className="bg-zinc-900 rounded-lg p-6 z-10 w-full max-w-md">
        <h3 className="text-lg font-semibold text-white mb-2">Als Menü?</h3>
        <p className="text-zinc-400 text-sm mb-4">Möchten Sie {promptItem.name} als Menü? Der Artikelpreis reduziert sich auf {formatPrice(promptItem.price * (1 - MENU_DISCOUNT))}.</p>

        <div className="flex gap-2">
          <button
            onClick={() => {
              setItemMenuFlag(promptItem.id, true)
              setPromptItem(null)
            }}
            className="btn-primary flex-1"
          >
            Ja, als Menü
          </button>
          <button
            onClick={() => {
              setItemMenuFlag(promptItem.id, false)
              setPromptItem(null)
            }}
            className="btn flex-1"
          >
            Nein
          </button>
        </div>
      </div>
    </div>
  )
}
