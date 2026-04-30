'use client'

import Image from 'next/image'
import { Plus, Minus } from 'lucide-react'
import { useState } from 'react'
import { useCartStore } from '@/store/cart'
import { formatPrice } from '@/lib/utils'
import type { MenuItem } from '@/types'
import { MENU_DISCOUNT } from '@/types'

const CATEGORY_EMOJI: Record<string, string> = {
  'cat-1': '🍔',
  'cat-2': '🍟',
  'cat-3': '🥤',
  'cat-4': '🍰',
}

function getItemEmoji(item: MenuItem): string {
  return CATEGORY_EMOJI[item.category_id] ?? '🍔'
}

function formatAllergensShort(codes?: string[]) {
  if (!codes || codes.length === 0) return null
  return `(${codes.join(', ')})`
}

export default function MenuItemCard({ item }: { item: MenuItem }) {
  const { items, addItem, updateQuantity, setPromptItem } = useCartStore()
  const cartItem = items.find((i) => i.menu_item.id === item.id)
  const quantity = cartItem?.quantity ?? 0
  const ELIGIBLE_CATEGORIES = ['cat-1', 'cat-2', 'cat-3']
  const unitPrice = cartItem?.isMenu ? item.price * (1 - MENU_DISCOUNT) : item.price

  function handleAdd(it: MenuItem) {
    addItem(it)
    // Always prompt for eligible items so the customer is asked for each choice.
    if (ELIGIBLE_CATEGORIES.includes(it.category_id)) {
      setPromptItem(it)
    }
  }

  return (
    <div className="card p-4 flex flex-col gap-3 hover:border-zinc-700 transition-colors">
      {/* Bild */}
      {item.image_url ? (
        <div className="relative w-full h-40 rounded-xl overflow-hidden bg-brand-surface">
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 300px"
          />
        </div>
      ) : (
        <div className="w-full h-40 rounded-xl bg-brand-surface flex items-center justify-center text-5xl select-none">
          {getItemEmoji(item)}
        </div>
      )}

      {/* Info */}
      <div className="flex-1">
        <h3 className="font-semibold text-white">{item.name}</h3>
        {item.description && (
          <p className="text-zinc-400 text-sm mt-1">{item.description}</p>
        )}
        {item.allergens && item.allergens.length > 0 && (
          <p className="text-zinc-400 text-xs mt-2">
            <span className="font-semibold text-zinc-300">Allergene:</span>{' '}
            {formatAllergensShort(item.allergens)}
          </p>
        )}
      </div>

      {/* Preis & Aktion */}
      <div className="flex items-center justify-between mt-auto">
        <span className="text-brand-primary font-bold text-lg">
          {formatPrice(unitPrice)}
        </span>

        {!item.is_available ? (
          <span className="text-zinc-500 text-sm">Nicht verfügbar</span>
        ) : quantity === 0 ? (
          <button
            onClick={() => handleAdd(item)}
            className="flex items-center gap-1.5 btn btn-primary btn-sm"
          >
            <Plus size={14} />
            Hinzufügen
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateQuantity(item.id, quantity - 1)}
              className="w-8 h-8 rounded-lg bg-brand-surface hover:bg-brand-surfaceLight flex items-center justify-center transition-colors"
            >
              <Minus size={14} />
            </button>
            <span className="w-6 text-center font-semibold text-white">
              {quantity}
            </span>
            <button
              onClick={() => handleAdd(item)}
              className="w-8 h-8 rounded-lg bg-brand-primary hover:bg-brand-primaryDark flex items-center justify-center transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>
        )}
      </div>
      {/* Global prompt is handled by MenuPrompt mounted in the layout */}
    </div>
  )
}
