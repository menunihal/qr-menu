import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { uploadImage } from '../lib/image'
import { inp, btn, btn2, type Run, type Note } from '../lib/ui'
import type { Restaurant } from '../lib/types'

export default function Profile({ r, run, note }: { r: Restaurant; run: Run; note: Note }) {
  const [f, setF] = useState({ restaurant_name: r.restaurant_name, description: r.description ?? '', contact_phone: r.contact_phone ?? '', location: r.location ?? '', logo_url: r.logo_url, cover_image_url: r.cover_image_url })
  const up = async (k: 'logo_url' | 'cover_image_url', file?: File) => {
    if (!file) return
    try { const u = await uploadImage(r.id, file, k === 'logo_url' ? 400 : 1600); setF(p => ({ ...p, [k]: u })) } catch (e) { note('err', (e as Error).message) }
  }
  const field = (k: 'logo_url' | 'cover_image_url', label: string) => (
    <div><p className="text-sm mb-1">{label}</p>
      {f[k] && <img src={f[k]!} alt="" className="h-24 rounded-lg mb-2 object-cover" />}
      <input type="file" accept="image/*" className="text-sm" onChange={e => up(k, e.target.files?.[0])} />
      {f[k] && <button className={btn2 + ' ml-2'} onClick={() => setF(p => ({ ...p, [k]: null }))}>Remove</button>}</div>)
  return (
    <div className="bg-white border border-line rounded-2xl p-4 space-y-3">
      <input className={inp} placeholder="Restaurant name" value={f.restaurant_name} onChange={e => setF({ ...f, restaurant_name: e.target.value })} />
      <textarea className={inp} rows={3} placeholder="Description" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
      <input className={inp} placeholder="Phone (optional)" value={f.contact_phone} onChange={e => setF({ ...f, contact_phone: e.target.value })} />
      <input className={inp} placeholder="Location (optional)" value={f.location} onChange={e => setF({ ...f, location: e.target.value })} />
      {field('logo_url', 'Logo')}{field('cover_image_url', 'Cover photograph')}
      <button className={btn} onClick={() => { if (!f.restaurant_name.trim()) return note('err', 'Restaurant name is required.'); run(supabase.from('restaurants').update({ restaurant_name: f.restaurant_name.trim(), description: f.description.trim() || null, contact_phone: f.contact_phone.trim() || null, location: f.location.trim() || null, logo_url: f.logo_url, cover_image_url: f.cover_image_url }).eq('id', r.id), 'Profile saved') }}>Save profile</button>
    </div>)
}
// end
