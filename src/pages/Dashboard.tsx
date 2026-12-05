import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { supabase } from '../lib/supabase'
import { uploadImage } from '../lib/image'
import Tables from './Tables'
import { CURRENCY, type Restaurant, type Category, type Item } from '../lib/types'

type Run = (p: PromiseLike<{ error: { message: string } | null }>, ok: string) => Promise<boolean>
type Note = (t: 'ok' | 'err', m: string) => void
const inp = 'w-full border border-line rounded-lg px-3 py-2 bg-white text-sm'
const btn = 'bg-olive text-white rounded-lg px-4 py-2 text-sm disabled:opacity-50'
const btn2 = 'border border-line rounded-lg px-3 py-2 text-sm bg-white'
const nextOrd = (l: { display_order: number }[]) => Math.max(0, ...l.map(x => x.display_order)) + 1

async function swap(table: string, l: { id: string; display_order: number }[], i: number, d: number, run: Run) {
  const a = l[i], b = l[i + d]; if (!b) return
  const r1 = await supabase.from(table).update({ display_order: b.display_order }).eq('id', a.id)
  const r2 = await supabase.from(table).update({ display_order: a.display_order }).eq('id', b.id)
  await run(Promise.resolve(r1.error ? r1 : r2), 'Order updated')
}

export default function Dashboard() {
  const nav = useNavigate()
  const [r, setR] = useState<Restaurant | null>(null)
  const [cats, setCats] = useState<Category[]>([]); const [items, setItems] = useState<Item[]>([])
  const [tab, setTab] = useState<'items' | 'cats' | 'profile' | 'qr' | 'tables'>('items')
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; m: string } | null>(null)
  const [err, setErr] = useState('')
  const note: Note = (t, m) => { setMsg({ t, m }); setTimeout(() => setMsg(null), 3500) }

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { nav('/admin/login'); return }
    const { data: ru, error } = await supabase.from('restaurant_users').select('restaurant_id').eq('user_id', session.user.id).limit(1).maybeSingle()
    if (error || !ru) { setErr('Your account is not linked to a restaurant.'); return }
    const [a, b, c] = await Promise.all([
      supabase.from('restaurants').select('*').eq('id', ru.restaurant_id).single(),
      supabase.from('categories').select('*').eq('restaurant_id', ru.restaurant_id).order('display_order'),
      supabase.from('menu_items').select('*').eq('restaurant_id', ru.restaurant_id).order('display_order')])
    if (a.error || b.error || c.error) { setErr('Could not load your restaurant.'); return }
    setR(a.data as Restaurant); setCats(b.data as Category[]); setItems(c.data as Item[])
  }, [nav])
  useEffect(() => { load() }, [load])

  const run: Run = async (p, ok) => {
    const { error } = await p
    if (error) { note('err', error.message); return false }
    note('ok', ok); await load(); return true
  }
  const logout = async () => { await supabase.auth.signOut(); nav('/admin/login') }

  if (err) return <div className="p-8 text-center"><p className="text-red-700">{err}</p><button className={btn2 + ' mt-4'} onClick={logout}>Sign out</button></div>
  if (!r) return <p className="p-10 text-center text-mute">Loading…</p>

  return (
    <div className="max-w-2xl mx-auto p-4 pb-20">
      {msg && <div className={`fixed top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-sm text-white shadow ${msg.t === 'ok' ? 'bg-olive' : 'bg-red-700'}`}>{msg.m}</div>}
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-serif text-2xl font-bold">{r.restaurant_name}</h1>
        <button className={btn2} onClick={logout}>Log out</button>
      </div>
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {([['items', 'Menu items'], ['cats', 'Categories'], ['profile', 'Profile'], ['qr', 'QR code'], ['tables', 'Tables']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap border ${tab === k ? 'bg-olive text-white border-olive' : 'bg-white border-line'}`}>{l}</button>))}
      </div>
      {tab === 'items' && <Items r={r} cats={cats} items={items} run={run} note={note} />}
      {tab === 'cats' && <Cats r={r} cats={cats} run={run} />}
      {tab === 'profile' && <Profile r={r} run={run} note={note} />}
      {tab === 'qr' && <QR r={r} />}
      {tab === 'tables' && <Tables r={r} note={note} />}
    </div>)
}

function Cats({ r, cats, run }: { r: Restaurant; cats: Category[]; run: Run }) {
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
          <button className={btn2 + ' text-red-700'} onClick={() => { if (window.confirm(`Delete “${c.category_name}” and ALL its food items? This cannot be undone.`)) run(supabase.from('categories').delete().eq('id', c.id), 'Category deleted') }}>Delete</button>
        </div>))}
    </div>)
}
       function Items({ r, cats, items, run, note }: { r: Restaurant; cats: Category[]; items: Item[]; run: Run; note: Note }) {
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
                <button className={btn2 + ' text-red-700'} onClick={() => { if (window.confirm(`Delete “${i.food_name}”? This cannot be undone.`)) run(supabase.from('menu_items').delete().eq('id', i.id), 'Item deleted') }}>Delete</button>
              </div>))}</div></section>)
      })}
    </div>)
}

function ItemForm({ r, cats, items, init, run, note, onDone }: { r: Restaurant; cats: Category[]; items: Item[]; init: Partial<Item>; run: Run; note: Note; onDone: () => void }) {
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

function Profile({ r, run, note }: { r: Restaurant; run: Run; note: Note }) {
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

function QR({ r }: { r: Restaurant }) {
  const url = `${window.location.origin}/menu/${r.public_slug}`
  const [src, setSrc] = useState('')
  useEffect(() => { QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#252525', light: '#ffffff' } }).then(setSrc) }, [url])
  return (
    <div className="bg-white border border-line rounded-2xl p-4 text-center space-y-3">
      {src ? <img src={src} alt="Menu QR code" className="w-64 h-64 mx-auto" /> : <p className="text-mute">Generating…</p>}
      <p className="text-sm text-mute break-all">{url}</p>
      <p className="text-xs text-mute">This QR code never changes when you edit the menu.</p>
      {src && <a className={btn + ' inline-block'} href={src} download={`${r.public_slug}-menu-qr.png`}>Download PNG</a>}
    </div>)
      }                                                                                                                                                                                                             }
