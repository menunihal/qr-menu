import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type KOrder = { id: string; order_no: number; table_name: string; status: string; note: string | null; created_at: string; items: { name: string; qty: number }[] }
type St = 'new' | 'accepted' | 'preparing' | 'ready'
const TABS: [St, string][] = [['new', 'New'], ['accepted', 'Accepted'], ['preparing', 'Preparing'], ['ready', 'Ready']]
const NEXT: Record<St, { to: string; label: string; reject?: boolean }[]> = {
  new: [{ to: 'accepted', label: 'Accept' }, { to: 'rejected', label: 'Reject', reject: true }],
  accepted: [{ to: 'preparing', label: 'Start preparing' }],
  preparing: [{ to: 'ready', label: 'Mark ready' }],
  ready: [],
}
const base = 'rounded-xl px-5 py-3 text-lg font-semibold transition active:scale-95 disabled:opacity-50'
const primary = base + ' bg-olive text-white'
const ghost = base + ' bg-white text-ink border border-line'
const reject = base + ' bg-white text-red-700 border border-red-200'

function beep(ctx: AudioContext) {
  const o = ctx.createOscillator(); const g = ctx.createGain()
  o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.25
  o.start(); o.stop(ctx.currentTime + 0.3)
}

export default function Kitchen() {
  const nav = useNavigate()
  const [rid, setRid] = useState<string | null>(null)
  const [orders, setOrders] = useState<KOrder[]>([])
  const [tab, setTab] = useState<St>('new')
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [offline, setOffline] = useState(false)
  const [sound, setSound] = useState(false)
  const [busy, setBusy] = useState('')
  const [tick, setTick] = useState(Date.now())
  const seen = useRef<Set<string> | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const soundOn = useRef(false)
  soundOn.current = sound

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { nav('/admin/login'); return }
      const { data, error } = await supabase.from('restaurant_users').select('restaurant_id').eq('user_id', session.user.id).limit(1).maybeSingle()
      if (error || !data) { setErr('Your account is not linked to a restaurant.'); return }
      setRid(data.restaurant_id)
    })()
  }, [nav])

  const load = useCallback(async () => {
    if (!rid) return
    const { data, error } = await supabase.rpc('get_kitchen_orders', { rid })
    if (error) { setOffline(true); return }
    setOffline(false)
    const rows = data as KOrder[]
    const fresh = rows.filter(o => o.status === 'new').map(o => o.id)
    if (seen.current && fresh.some(id => !seen.current!.has(id)) && soundOn.current && ctx.current) beep(ctx.current)
    seen.current = new Set(rows.map(o => o.id))
    setOrders(rows)
  }, [rid])

  useEffect(() => {
    if (!rid) return
    load()
    const a = window.setInterval(load, 5000)
    const b = window.setInterval(() => setTick(Date.now()), 30000)
    return () => { window.clearInterval(a); window.clearInterval(b) }
  }, [rid, load])

  async function setStatus(o: KOrder, to: string) {
    if (to === 'rejected' && !window.confirm(`Reject order #${o.order_no}?`)) return
    setBusy(o.id)
    const { error } = await supabase.rpc('set_order_status', { oid: o.id, ns: to })
    if (error) { setMsg(error.message); window.setTimeout(() => setMsg(''), 4000) } else await load()
    setBusy('')
  }
  function toggleSound() {
    if (!sound) {
      try { ctx.current = ctx.current ?? new AudioContext(); void ctx.current.resume(); beep(ctx.current) } catch { setMsg('Sound is not supported on this device.'); return }
    }
    setSound(s => !s)
  }
  async function logout() { await supabase.auth.signOut(); nav('/admin/login') }

  if (err) return <div className="p-8 text-center"><p className="text-red-700">{err}</p><button className={ghost + ' mt-4'} onClick={logout}>Sign out</button></div>
  if (!rid) return <p className="p-10 text-center text-mute text-xl">Loading…</p>

  const count = (s: St) => orders.filter(o => o.status === s).length
  const list = orders.filter(o => o.status === tab)

  return (
    <div className="max-w-6xl mx-auto px-3 pb-10">
      <div className="sticky top-0 z-10 bg-ivory pt-3 pb-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2"><h1 className="font-serif text-3xl font-bold">Kitchen</h1><span title={offline ? 'Offline' : 'Live'} className={`w-3 h-3 rounded-full ${offline ? 'bg-red-600' : 'bg-green-600'}`} /></div>
          <div className="flex gap-2"><button className={ghost + ' !px-4 !py-2 !text-base'} onClick={toggleSound}>{sound ? 'Sound on' : 'Sound off'}</button><button className={ghost + ' !px-4 !py-2 !text-base'} onClick={logout}>Log out</button></div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-xl py-2 text-base font-semibold border transition ${tab === k ? 'bg-ink text-white border-ink' : 'bg-white border-line'}`}>
              {l}
              <span className={`ml-1 inline-block min-w-[1.5rem] rounded-full px-1.5 text-sm ${k === 'new' && count(k) > 0 && tab !== k ? 'bg-olive text-white animate-pulse' : 'bg-ivory text-ink'}`}>{count(k)}</span>
            </button>))}
        </div>
      </div>
      {offline && <div className="bg-red-700 text-white rounded-xl px-4 py-2 mb-3 text-lg">Connection problem. Retrying…</div>}
      {msg && <div className="bg-ink text-white rounded-xl px-4 py-2 mb-3 text-lg">{msg}</div>}
      {list.length === 0 && <p className="text-center text-mute text-xl py-16">No {tab} orders</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map(o => {
          const age = Math.max(0, Math.floor((tick - new Date(o.created_at).getTime()) / 60000))
          return (
            <div key={o.id} className={`card-in bg-white rounded-2xl p-4 space-y-3 border shadow-sm ${tab === 'new' ? 'border-olive border-2' : 'border-line'}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 bg-ink text-white rounded-xl px-3 py-1 text-3xl font-bold tabular-nums">#{o.order_no}</span>
                  <span className="text-2xl font-bold truncate">{o.table_name}</span>
                </div>
                <span className={`text-lg font-semibold tabular-nums ${age >= 20 ? 'text-red-700' : age >= 10 ? 'text-amber-600' : 'text-mute'}`}>{age} min</span>
              </div>
              <ul className="space-y-1">{o.items.map((i, n) => <li key={n} className="text-2xl"><span className="inline-block min-w-[2.5rem] font-bold text-olive">{i.qty}×</span>{i.name}</li>)}</ul>
              {o.note && <p className="text-xl bg-ivory rounded-xl px-3 py-2">Note: {o.note}</p>}
              <div className="flex flex-wrap gap-2">
                {NEXT[tab].map(n => <button key={n.to} disabled={busy === o.id} className={n.reject ? reject : primary} onClick={() => setStatus(o, n.to)}>{n.label}</button>)}
                {tab === 'ready' && <p className="text-mute text-lg">Waiting for the waiter to collect</p>}
              </div>
            </div>)
        })}
      </div>
    </div>)
}
// end
