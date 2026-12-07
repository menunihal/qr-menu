import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { btn2, type Run, type Note } from '../lib/ui'
import type { Restaurant, Category, Item } from '../lib/types'
import Cats from './Cats'
import Items from './Items'
import Profile from './Profile'
import QR from './QR'
import Tables from './TablesPage'
import OrdersTab from './OrdersTab'
import AnalyticsTab from './AnalyticsTab'

type Tab = 'items' | 'orders' | 'analytics' | 'cats' | 'profile' | 'qr' | 'tables'

export default function Dashboard() {
  const nav = useNavigate()
  const [r, setR] = useState<Restaurant | null>(null)
  const [role, setRole] = useState('')
  const [cats, setCats] = useState<Category[]>([]); const [items, setItems] = useState<Item[]>([])
  const [tab, setTab] = useState<Tab>('items')
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; m: string } | null>(null)
  const [err, setErr] = useState('')
  const note: Note = (t, m) => { setMsg({ t, m }); setTimeout(() => setMsg(null), 3500) }

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { nav('/admin/login'); return }
    const { data: ru, error } = await supabase.from('restaurant_users').select('restaurant_id,role').eq('user_id', session.user.id).limit(1).maybeSingle()
    if (error || !ru) { setErr('Your account is not linked to a restaurant.'); return }
    if (ru.role === 'kitchen') { nav('/kitchen'); return }
    setRole(ru.role)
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
  const all: [Tab, string][] = [['items', 'Menu items'], ['orders', 'Orders'], ['analytics', 'Analytics'], ['cats', 'Categories'], ['profile', 'Profile'], ['qr', 'QR code'], ['tables', 'Tables']]
  const tabs = all.filter(([k]) => k !== 'analytics' || role === 'owner')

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
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap border ${tab === k ? 'bg-olive text-white border-olive' : 'bg-white border-line'}`}>{l}</button>))}
      </div>
      {tab === 'items' && <Items r={r} cats={cats} items={items} run={run} note={note} />}
      {tab === 'orders' && <OrdersTab r={r} note={note} />}
      {tab === 'analytics' && role === 'owner' && <AnalyticsTab r={r} note={note} />}
      {tab === 'cats' && <Cats r={r} cats={cats} run={run} />}
      {tab === 'profile' && <Profile r={r} run={run} note={note} />}
      {tab === 'qr' && <QR r={r} />}
      {tab === 'tables' && <Tables r={r} note={note} />}
    </div>)
}
// end
