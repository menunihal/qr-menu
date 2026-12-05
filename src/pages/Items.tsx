import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { btn, btn2, swap, type Run, type Note } from '../lib/ui'
import { CURRENCY, type Restaurant, type Category, type Item } from '../lib/types'
import ItemForm from './ItemForm'

export default function Items({ r, cats, items, run, note }: { r: Restaurant; cats: Category[]; items: Item[]; run: Run; note: Note }) {
  const [edit, setEdit] = useState<Partial<Item> | null>(null)
  if (cats.length === 0) return <p className="text-sm text-mute">Create a category first, then add food items.</p>
  if (edit) return <ItemForm r={r} cats={cats} items={items} init={edit} run={run} note={note} onDone={() => setEdit(null)} />
  return (
    <div className="space-y-5">
      <button className={btn} onClick={() => setEdit({})}>+ Add food item</button>
      {cats.map(c => {
        const list = items.filter(i => i.category_id === c.id)
        return (
          <section key={c.id}><h2 className="font-serif text-xl font-bold mb-2">{c.category_name}</h2>
            {list.length === 0 && <p className="text-sm text-mute">No items.</p>}
            <div className="space-y-2">{list.map((i, idx) => (
              <div key={i.id} className="bg-white border border-line rounded-xl p-3 flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-ivory overflow-hidden shrink-0">{i.image_url && <img src={i.image_url} alt="" className="w-full h-full object-cover" />}</div>
                <div className="flex-1 min-w-0"><p className="font-medium truncate">{i.food_name}</p><p className="text-xs text-mute">{CURRENCY}{i.price} · {i.food_type === 'veg' ? 'Veg' : 'Non-veg'}</p></div>
                <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={i.is_available} onChange={e => run(supabase.from('menu_items').update({ is_available: e.target.checked }).eq('id', i.id), 'Availability updated')} />Available</label>
                <button className={btn2} disabled={idx === 0} onClick={() => swap('menu_items', list, idx, -1, run)}>↑</button>
                <button className={btn2} disabled={idx === list.length - 1} onClick={() => swap('menu_items', list, idx, 1, run)}>↓</button>
                <button className={btn2} onClick={() => setEdit(i)}>Edit</button>
                <button className={btn2 + ' text-red-700'} onClick={() => { if (window.confirm(`Delete ${i.food_name}? This cannot be undone.`)) run(supabase.from('menu_items').delete().eq('id', i.id), 'Item deleted') }}>Delete</button>
              </div>))}</div></section>)
      })}
    </div>)
}
// end
