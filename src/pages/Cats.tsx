import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { inp, btn, nextOrd, swap, type Run } from '../lib/ui'
import { IconBtn, ArrowUp, ArrowDown, Pencil, Trash } from '../lib/Icons'
import type { Restaurant, Category } from '../lib/types'

export default function Cats({ r, cats, run }: { r: Restaurant; cats: Category[]; run: Run }) {
  const [name, setName] = useState('')
  return (
    <div>
      <div className="flex gap-2 mb-3">
        <input className={inp} placeholder="New category name" value={name} onChange={e => setName(e.target.value)} />
        <button className={btn} onClick={async () => { if (!name.trim()) return; if (await run(supabase.from('categories').insert({ restaurant_id: r.id, category_name: name.trim(), display_order: nextOrd(cats) }), 'Category created')) setName('') }}>Add</button>
      </div>
      {cats.length === 0 && <p className="text-sm text-mute">No categories yet.</p>}
      {cats.map((c, i) => (
        <div key={c.id} className="flex items-center gap-1 py-3 border-b border-line">
          <span className="flex-1 font-medium truncate">{c.category_name}</span>
          <IconBtn label="Move up" tone="mute" disabled={i === 0} onClick={() => swap('categories', cats, i, -1, run)}><ArrowUp /></IconBtn>
          <IconBtn label="Move down" tone="mute" disabled={i === cats.length - 1} onClick={() => swap('categories', cats, i, 1, run)}><ArrowDown /></IconBtn>
          <IconBtn label="Rename" onClick={() => { const n = window.prompt('Rename category', c.category_name); if (n && n.trim()) run(supabase.from('categories').update({ category_name: n.trim() }).eq('id', c.id), 'Category renamed') }}><Pencil /></IconBtn>
          <IconBtn label="Delete" tone="danger" onClick={() => { if (window.confirm(`Delete ${c.category_name} and ALL its food items? This cannot be undone.`)) run(supabase.from('categories').delete().eq('id', c.id), 'Category deleted') }}><Trash /></IconBtn>
        </div>))}
    </div>)
}
// end
