import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type KOrder = { id: string; order_no: number; table_name: string; status: string; note: string | null; created_at: string; items: { name: string; qty: number }[] }
const NEXT: Record<string, { to: string; label: string }[]> = {
  new: [{ to: 'accepted', label: 'Accept' }, { to: 'rejected', label: 'Reject' }],
  accepted: [{ to: 'preparing', label: 'Start preparing' }],
  preparing: [{ to: 'ready', label: 'Mark ready' }],
}
const COLS: [string, string][] = [['new', 'New'], ['accepted', 'Accepted'], ['preparing', 'Preparing'], ['ready', 'Ready']]
const bigBtn = 'rounded-xl px-5 py-3 text-lg font-semibold border border-line bg-white'

function beep(ctx: AudioContext) {
  const o = ctx.createOscillator(); const g = ctx.createGain()
  o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.25
  o.start(); o.stop(ctx.currentTime + 0.3)
}

export default function Kitchen() {
  const nav = useNavigate()
  const [rid, setRid] = useState<string | null>(null)
  const [orders, setOrders] = useState<KOrder[]>([])
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [offline, setOffline] = useState(false)
  const [sound, setSound] = useState(false)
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
    const { error } = await supabase.rpc('set_order_status', { oid: o.id, ns: to })
    if (error) { setMsg(error.message); window.setTimeout(() => setMsg(''), 4000); return }
    await load()
  }
  function toggleSound() {
    if (!sound) {
      try { ctx.current = ctx.current ?? new AudioContext(); void ctx.current.resume(); beep(ctx.current) } catch { setMsg('Sound is not supported on this device.'); return }
    }
    setSound(s => !s)
  }
  async function logout() { await supabase.auth.signOut(); nav('/admin/login') }
  const mins = (iso: string) => Math.max(0, Math.floor((tick - new Date(iso).getTime()) / 60000))

  if (err) return <div className="p-8 text-center"><p className="text-red-700">{err}</p><button className={bigBtn + ' mt-4'} onClick={logout}>Sign out</button></div>
  if (!rid) return <p className="p-10 text-center text-mute text-xl">Loading…</p>

  return (
    <div className="p-3 max-w-7xl mx-auto">
      <div className="sticky top-0 z-10 bg-ivory pb-3 flex flex-wrap items-center gap-2 justify-between">
        <h1 className="font-serif text-3xl font-bold">Kitchen</h1>
        <div className="flex gap-2"><button className={bigBtn} onClick={toggleSound}>{sound ? 'Sound on' : 'Sound off'}</button><button className={bigBtn} onClick={logout}>Log out</button></div>
      </div>
      {offline && <div className="bg-red-700 text-white rounded-xl px-4 py-2 mb-3 text-lg">Connection problem. Retrying…</div>}
      {msg && <div className="bg-ink text-white rounded-xl px-4 py-2 mb-3 text-lg">{msg}</div>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLS.map(([st, title]) => {
          const list = orders.filter(o => o.status === st)
          return (
            <section key={st} className="space-y-3">
              <h2 className="font-serif text-2xl font-bold">{title} ({list.length})</h2>
              {list.length === 0 && <p className="text-mute">None</p>}
              {list.map(o => (
                <div key={o.id} className={`bg-white rounded-2xl p-4 space-y-3 border ${st === 'new' ? 'border-olive border-4' : 'border-line'}`}>
                  <div className="flex justify-between items-baseline"><p className="text-3xl font-bold">{o.table_name}</p><p className="text-mute">#{o.order_no} · {mins(o.created_at)} min</p></div>
                  <div className="space-y-1">{o.items.map((i, n) => <p key={n} className="text-2xl"><span className="font-bold">{i.qty} ×</span> {i.name}</p>)}</div>
                  {o.note && <p className="text-xl bg-ivory rounded-xl px-3 py-2">Note: {o.note}</p>}
                  <div className="flex flex-wrap gap-2">
                    {(NEXT[st] ?? []).map(n => <button key={n.to} className={n.to === 'rejected' ? bigBtn + ' text-red-700' : 'bg-olive text-white ' + bigBtn} onClick={() => setStatus(o, n.to)}>{n.label}</button>)}
                  </div>
                </div>))}
            </section>)
        })}
      </div>
    </div>)
}
// end
