import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { btn, swap, type Run, type Note } from '../lib/ui'
import { CURRENCY, type Restaurant, type Category, type Item } from '../lib/types'
import Dot from '../lib/Dot'
import { Toggle, IconBtn, ArrowUp, ArrowDown, Pencil, Trash, Utensils } from '../lib/Icons'
import ItemForm from './ItemForm'

export default function Items({ r, cats, items, run, note }: { r: Restaurant; cats: Category[]; items: Item[]; run: Run; note: Note }) {
  const [edit, setEdit] = useState<Partial<Item> | null>(null)
  if (cats.length === 0) return <p className="text-sm text-mute">Create a category first, then add food items.</p>
  if (edit) return <ItemForm r={r} cats={cats} items={items} init={edit} run={run} note={note} onDone={() => setEdit(null)} />
  return (
    <div className="space-y-6">
      <button className={btn} onClick={() => setEdit({})}>+ Add food item</button>
      {cats.map(c => {
        const list = items.filter(i => i.category_id === c.id)
        return (
          <section key={c.id}>
            <h2 className="font-serif text-xl font-bold mb-1">{c.category_name}</h2>
            {list.length === 0 && <p className="text-sm text-mute">No items.</p>}
            {list.map((i, idx) => (
              <div key={i.id} className="py-4 border-b border-line">
                <div className="flex gap-4">
                  <div className="w-20 h-20 shrink-0 rounded-2xl bg-ivory overflow-hidden flex items-center justify-center text-olive/50">
                    {i.image_url ? <img src={i.image_url} alt="" className="w-full h-full object-cover" /> : <Utensils className="w-8 h-8" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><Dot veg={i.food_type === 'veg'} /><p className="font-medium truncate">{i.food_name}</p></div>
                    {i.description && <p className="text-sm text-mute truncate">{i.description}</p>}
                    <p className="font-semibold text-olive">{CURRENCY}{i.price}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-3 text-mute text-sm">
                    <Toggle on={i.is_available} label="Available" onChange={v => run(supabase.from('menu_items').update({ is_available: v }).eq('id', i.id), 'Availability updated')} />
                    <span>Available</span>
                  </div>
                  <div className="flex items-center">
                    <IconBtn label="Move up" tone="mute" disabled={idx === 0} onClick={() => swap('menu_items', list, idx, -1, run)}><ArrowUp /></IconBtn>
                    <IconBtn label="Move down" tone="mute" disabled={idx === list.length - 1} onClick={() => swap('menu_items', list, idx, 1, run)}><ArrowDown /></IconBtn>
                    <IconBtn label="Edit" onClick={() => setEdit(i)}><Pencil /></IconBtn>
                    <IconBtn label="Delete" tone="danger" onClick={() => { if (window.confirm(`Delete ${i.food_name}? This cannot be undone.`)) run(supabase.from('menu_items').delete().eq('id', i.id), 'Item deleted') }}><Trash /></IconBtn>
                  </div>
                </div>
              </div>))}
          </section>)
      })}
    </div>)
}
// end
