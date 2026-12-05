import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { inp, btn, btn2, nextOrd, swap, type Run } from '../lib/ui'
import type { Restaurant, Category } from '../lib/types'

export default function Cats({ r, cats, run }: { r: Restaurant; cats: Category[]; run: Run }) {
  const [name, setName] = useState('')
  return (
    <div className="space-y-3">
      <div className="flex gap-2"><input className={inp} placeholder="New category name" value={name} onChange={e => setName(e.target.value)} />
        <button className={btn} onClick={async () => { if (!name.trim()) return; if (await run(supabase.from('categories').insert({ restaurant_id: r.id, category_name: name.trim(), display_order: nextOrd(cats) }), 'Category created')) setName('') }}>Add</button></div>
      {cats.length === 0 && <p className="text-sm text-mute">No categories yet.</p>}
      {cats.map((c, i) => (
        <div key={c.id} className="bg-white border border-line rounded-xl p-3 flex items-center gap-2">
          <span className="flex-1">{c.category_name}</span>
          <button className={btn2} disabled={i === 0} onClick={() => swap('categories', cats, i, -1, run)}>↑</button>
          <button className={btn2} disabled={i === cats.length - 1} onClick={() => swap('categories', cats, i, 1, run)}>↓</button>
          <button className={btn2} onClick={() => { const n = window.prompt('Rename category', c.category_name); if (n && n.trim()) run(supabase.from('categories').update({ category_name: n.trim() }).eq('id', c.id), 'Category renamed') }}>Rename</button>
          <button className={btn2 + ' text-red-700'} onClick={() => { if (window.confirm(`Delete ${c.category_name} and ALL its food items? This cannot be undone.`)) run(supabase.from('categories').delete().eq('id', c.id), 'Category deleted') }}>Delete</button>
        </div>))}
    </div>)
}
// end
