import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { uploadImage } from '../lib/image'
import { inp, btn, btn2, nextOrd, type Run, type Note } from '../lib/ui'
import { CURRENCY, type Restaurant, type Category, type Item } from '../lib/types'

export default function ItemForm({ r, cats, items, init, run, note, onDone }: { r: Restaurant; cats: Category[]; items: Item[]; init: Partial<Item>; run: Run; note: Note; onDone: () => void }) {
  const [f, setF] = useState({ food_name: init.food_name ?? '', description: init.description ?? '', price: init.price !== undefined ? String(init.price) : '', category_id: init.category_id ?? cats[0].id, food_type: init.food_type ?? 'veg', is_available: init.is_available ?? true, image_url: init.image_url ?? (null as string | null) })
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: unknown) => setF(p => ({ ...p, [k]: v }))
  async function pick(file?: File) {
    if (!file) return; setBusy(true)
    try { set('image_url', await uploadImage(r.id, file, 1200)) } catch (e) { note('err', (e as Error).message) }
    setBusy(false)
  }
  async function save() {
    if (!f.food_name.trim() || f.price === '' || !(Number(f.price) >= 0)) { note('err', 'Name and a valid price are required.'); return }
    const row = { restaurant_id: r.id, food_name: f.food_name.trim(), description: f.description.trim() || null, price: Number(f.price), category_id: f.category_id, food_type: f.food_type, is_available: f.is_available, image_url: f.image_url }
    const ok = init.id
      ? await run(supabase.from('menu_items').update(row).eq('id', init.id), 'Item updated')
      : await run(supabase.from('menu_items').insert({ ...row, display_order: nextOrd(items.filter(i => i.category_id === f.category_id)) }), 'Item added')
    if (ok) onDone()
  }
  return (
    <div className="bg-white border border-line rounded-2xl p-4 space-y-3">
      <h2 className="font-serif text-xl font-bold">{init.id ? 'Edit item' : 'New item'}</h2>
      <input className={inp} placeholder="Food name" value={f.food_name} onChange={e => set('food_name', e.target.value)} />
      <textarea className={inp} rows={2} placeholder="Short description (optional)" value={f.description} onChange={e => set('description', e.target.value)} />
      <input className={inp} type="number" min="0" step="0.01" placeholder={`Price (${CURRENCY})`} value={f.price} onChange={e => set('price', e.target.value)} />
      <select className={inp} value={f.category_id} onChange={e => set('category_id', e.target.value)}>{cats.map(c => <option key={c.id} value={c.id}>{c.category_name}</option>)}</select>
      <select className={inp} value={f.food_type} onChange={e => set('food_type', e.target.value)}><option value="veg">Vegetarian</option><option value="non_veg">Non-vegetarian</option></select>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_available} onChange={e => set('is_available', e.target.checked)} />Available</label>
      <div className="flex items-center gap-3">
        <div className="w-20 h-20 rounded-lg bg-ivory overflow-hidden">{f.image_url && <img src={f.image_url} alt="" className="w-full h-full object-cover" />}</div>
        <div className="space-y-2"><input type="file" accept="image/*" onChange={e => pick(e.target.files?.[0])} className="text-sm" />
          {busy && <p className="text-xs text-mute">Uploading…</p>}
          {f.image_url && <button className={btn2} onClick={() => set('image_url', null)}>Remove photo</button>}</div>
      </div>
      <div className="flex gap-2"><button className={btn} disabled={busy} onClick={save}>Save</button><button className={btn2} onClick={onDone}>Cancel</button></div>
    </div>)
}
// end
