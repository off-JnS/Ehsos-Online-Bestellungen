'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils'
import type { MenuCategory, MenuItem } from '@/types'
import { Eye, EyeOff, Edit2, Check, X } from 'lucide-react'
import toast from 'react-hot-toast'

export default function MenueVerwaltungPage() {
  const [categories, setCategories] = useState<MenuCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [editingItem, setEditingItem] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<{ name: string; price: string; description: string }>({ name: '', price: '', description: '' })

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('menu_categories')
      .select('*, items:menu_items(*)')
      .order('sort_order')
      .order('sort_order', { referencedTable: 'menu_items' })
      .then(({ data }) => {
        setCategories((data as MenuCategory[]) ?? [])
        setLoading(false)
      })
  }, [])

  const toggleAvailability = async (item: MenuItem) => {
    const supabase = createClient()
    const { error } = await supabase
      .from('menu_items')
      .update({ is_available: !item.is_available })
      .eq('id', item.id)
    if (error) { toast.error('Fehler beim Aktualisieren.'); return }
    setCategories((prev) =>
      prev.map((cat) => ({
        ...cat,
        items: cat.items?.map((i) =>
          i.id === item.id ? { ...i, is_available: !i.is_available } : i
        ),
      }))
    )
    toast.success(item.is_available ? 'Artikel deaktiviert' : 'Artikel aktiviert')
  }

  const startEdit = (item: MenuItem) => {
    setEditingItem(item.id)
    setEditValues({ name: item.name, price: String(item.price), description: item.description ?? '' })
  }

  const saveEdit = async (item: MenuItem) => {
    const price = parseFloat(editValues.price)
    if (isNaN(price) || price <= 0) { toast.error('Ungültiger Preis.'); return }
    const supabase = createClient()
    const { error } = await supabase
      .from('menu_items')
      .update({ name: editValues.name, price, description: editValues.description })
      .eq('id', item.id)
    if (error) { toast.error('Fehler beim Speichern.'); return }
    setCategories((prev) =>
      prev.map((cat) => ({
        ...cat,
        items: cat.items?.map((i) =>
          i.id === item.id ? { ...i, name: editValues.name, price, description: editValues.description } : i
        ),
      }))
    )
    setEditingItem(null)
    toast.success('Gespeichert!')
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    )
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-black text-white mb-8">Menü verwalten</h1>

      <div className="space-y-8">
        {categories.map((category) => (
          <div key={category.id}>
            <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <span className="w-1 h-5 bg-brand-primary rounded-full" />
              {category.name}
              <span className="text-zinc-500 font-normal text-sm ml-1">
                ({category.items?.length ?? 0} Artikel)
              </span>
            </h2>
            <div className="card divide-y divide-zinc-800">
              {category.items?.map((item) => (
                <div key={item.id} className="flex items-center gap-4 p-4">
                  {editingItem === item.id ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input className="input text-sm py-2 col-span-1" value={editValues.name} onChange={(e) => setEditValues(p => ({ ...p, name: e.target.value }))} placeholder="Name" />
                      <input className="input text-sm py-2" value={editValues.description} onChange={(e) => setEditValues(p => ({ ...p, description: e.target.value }))} placeholder="Beschreibung" />
                      <input className="input text-sm py-2" type="number" step="0.01" value={editValues.price} onChange={(e) => setEditValues(p => ({ ...p, price: e.target.value }))} placeholder="Preis" />
                    </div>
                  ) : (
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium ${item.is_available ? 'text-white' : 'text-zinc-500 line-through'}`}>
                        {item.name}
                      </p>
                      {item.description && (
                        <p className="text-zinc-500 text-xs truncate">{item.description}</p>
                      )}
                    </div>
                  )}

                  <span className="text-brand-primary font-semibold shrink-0">
                    {formatPrice(item.price)}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    {editingItem === item.id ? (
                      <>
                        <button onClick={() => saveEdit(item)} className="p-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors">
                          <Check size={14} />
                        </button>
                        <button onClick={() => setEditingItem(null)} className="p-1.5 rounded-lg bg-zinc-700 text-zinc-400 hover:bg-zinc-600 transition-colors">
                          <X size={14} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEdit(item)} className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white transition-colors">
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => toggleAvailability(item)}
                          className={`p-1.5 rounded-lg transition-colors ${item.is_available ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-zinc-800 text-zinc-500 hover:bg-zinc-700'}`}
                          title={item.is_available ? 'Deaktivieren' : 'Aktivieren'}
                        >
                          {item.is_available ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
