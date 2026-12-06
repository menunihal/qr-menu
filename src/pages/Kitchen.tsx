import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type KOrder = { id: string; order_no: number; table_name: string; status: string; note: string | null; created_at: string; items: { name: string; qty: number }[] }
type St = 'new' | 'accepted' | 'preparing' | 'ready'
const ORDER: St[] = ['new', 'accepted', 'preparing', 'ready']
const COL: Record<St, { label: string; strip: string; dot: string; action?: { to: string; label: string } }> = {
  new: { label: 'New', strip: 'border-l-olive', dot: 'bg-olive', action: { to: 'accepted', label: 'Accept order' } },
  accepted: { label: 'Accepted', strip: 'border-l-sky-500', dot: 'bg-sky-500', action: { to: 'preparing', label: 'Start preparing' } },
  preparing: { label: 'Preparing', strip: 'border-l-amber-500', dot: 'bg-amber-500', action: { to: 'ready', label: 'Mark ready' } },
  ready: { label: 'Ready', strip: 'border-l-green-600', dot: 'bg-green-600' },
}
const primary = 'flex-1 rounded-xl bg-olive text-white py-4 text-xl font-semibold transition active:scale-[0.98] disabled:opacity-50'
const rejectBtn = 'rounded-xl border border-red-200 bg-white text-red-700 px-5 py-4 text-lg font-semibold transition active:scale-[0.98] disabled:opacity-50'
const small = 'rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium'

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

  if (err) return <div className="p-8 text-center"><p className="text-red-700">{err}</p><button className={small + ' mt-4'} onClick={logout}>Sign out</button></div>
  if (!rid) return <p className="p-10 text-center text-mute text-xl">Loading…</p>

  const list = orders.filter(o => o.status === tab)
  const clock = new Date(tick).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 bg-ivory/95 backdrop-blur border-b border-line">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-3xl font-bold leading-none">Kitchen</h1>
            <span title={offline ? 'Offline' : 'Live'} className={`w-3 h-3 rounded-full ${offline ? 'bg-red-600' : 'bg-green-600'}`} />
            <span className="text-sm text-mute tabular-nums">{clock}</span>
          </div>
          <div className="flex gap-2"><button className={small} onClick={toggleSound}>{sound ? 'Sound on' : 'Sound off'}</button><button className={small} onClick={logout}>Log out</button></div>
        </div>
        <div className="max-w-5xl mx-auto px-4 pb-3 grid grid-cols-4 gap-2">
          {ORDER.map(k => {
            const n = orders.filter(o => o.status === k).length
            return (
              <button key={k} onClick={() => setTab(k)} className={`rounded-2xl px-2 py-2 text-center transition border ${tab === k ? 'bg-white border-ink shadow-sm' : 'border-line'}`}>
                <span className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-mute"><i className={`w-2 h-2 rounded-full ${COL[k].dot}`} />{COL[k].label}</span>
                <span className={`block text-2xl font-bold tabular-nums ${k === 'new' && n > 0 && tab !== k ? 'animate-pulse text-olive' : ''}`}>{n}</span>
              </button>)
          })}
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-4">
        {offline && <div className="bg-red-700 text-white rounded-xl px-4 py-2 mb-3 text-lg">Connection problem. Retrying…</div>}
        {msg && <div className="bg-ink text-white rounded-xl px-4 py-2 mb-3 text-lg">{msg}</div>}
        {list.length === 0 && <div className="text-center py-20 text-mute"><p className="text-5xl mb-2">✓</p><p className="text-xl">No {COL[tab].label.toLowerCase()} orders</p></div>}
        <div className="grid gap-4 md:grid-cols-2">
          {list.map(o => {
            const age = Math.max(0, Math.floor((tick - new Date(o.created_at).getTime()) / 60000))
            const act = COL[tab].action
            return (
              <article key={o.id} className={`card-in bg-white rounded-2xl border border-line border-l-8 ${COL[tab].strip} shadow-sm p-4 space-y-3`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-4xl font-bold tabular-nums leading-none">#{o.order_no}</span>
                    <span className="rounded-full bg-ivory border border-line px-3 py-1 text-lg font-semibold truncate">{o.table_name}</span>
                  </div>
                  <span className={`shrink-0 text-lg font-semibold tabular-nums ${age >= 20 ? 'text-red-700' : age >= 10 ? 'text-amber-600' : 'text-mute'}`}>{age}m</span>
                </div>
                <ul className="divide-y divide-line">
                  {o.items.map((i, n) => (
                    <li key={n} className="flex items-center gap-3 py-2">
                      <span className="w-10 h-10 shrink-0 rounded-lg bg-ivory text-olive text-xl font-bold flex items-center justify-center tabular-nums">{i.qty}</span>
                      <span className="text-xl font-medium">{i.name}</span>
                    </li>))}
                </ul>
                {o.note && <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-lg">Note: {o.note}</p>}
                {act && (
                  <div className="flex gap-2">
                    <button disabled={busy === o.id} className={primary} onClick={() => setStatus(o, act.to)}>{act.label}</button>
                    {tab === 'new' && <button disabled={busy === o.id} className={rejectBtn} onClick={() => setStatus(o, 'rejected')}>Reject</button>}
                  </div>)}
                {tab === 'ready' && <p className="text-center text-green-700 font-semibold text-lg">Ready for pickup</p>}
              </article>)
          })}
        </div>
      </main>
