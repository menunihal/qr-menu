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
