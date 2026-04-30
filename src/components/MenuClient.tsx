"use client"

import { useEffect, useMemo, useState } from 'react'
import MenuItemCard from '@/components/MenuItemCard'
import type { MenuCategory } from '@/types'
import { ALLERGEN_LABELS } from '@/lib/allergens'

export default function MenuClient() {
  const [menu, setMenu] = useState<MenuCategory[]>([])

  useEffect(() => {
    let mounted = true
    fetch('/menu.json')
      .then((res) => res.json())
      .then((data) => {
        if (mounted) setMenu(data)
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  const sortedCategories = useMemo(
    () => [...menu].sort((a, b) => a.sort_order - b.sort_order),
    [menu]
  )

  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const visibleCategories = useMemo(() => {
    if (selectedCategory === 'all') return sortedCategories
    return sortedCategories.filter((c) => c.id === selectedCategory)
  }, [selectedCategory, sortedCategories])

  return (
    <section id="menu" className="max-w-6xl mx-auto px-4 py-12">
      <h2 className="text-3xl font-black text-white mb-4">Unser Menü</h2>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setSelectedCategory('all')}
          aria-pressed={selectedCategory === 'all'}
          className={`px-3 py-1 rounded-full text-sm ${
            selectedCategory === 'all' ? 'bg-brand-primary text-black' : 'bg-brand-surface text-white'
          }`}
        >
          Alle
        </button>

        {sortedCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            aria-pressed={selectedCategory === category.id}
            className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${
              selectedCategory === category.id ? 'bg-brand-primary text-black' : 'bg-brand-surface text-white'
            }`}
          >
            {category.name}
          </button>
        ))}
      </div>

      <div className="space-y-12">
        {visibleCategories.map((category) => (
          <div key={category.id}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-1 h-6 bg-brand-primary rounded-full inline-block" />
              {category.name}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {category.items
                ?.filter((item) => item.is_available)
                .map((item) => (
                  <MenuItemCard key={item.id} item={item} />
                ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 text-xs text-zinc-400 border-t border-zinc-800 pt-4">
        <h4 className="font-semibold text-white mb-2">Allergene Legende</h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {Object.entries(ALLERGEN_LABELS).map(([code, label]) => (
            <div key={code} className="flex gap-2 items-baseline">
              <span className="font-semibold text-zinc-300">{code}</span>
              <span className="text-zinc-400">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
