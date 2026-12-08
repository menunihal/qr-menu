import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { btn2, inp, type Note } from '../lib/ui'
import type { Restaurant } from '../lib/types'
import OrderCard, { ACTIVE, type Ord } from './OrderCard'

function beep(ctx: AudioContext) {
  const o = ctx.createOscillator(); const g = ctx.createGain()
  o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.2
  o.start(); o.stop(ctx.currentTime + 0.25)
}

export default function OrdersTab({ r, note }: { r: Restaurant; note: Note }) {
  const tz = (r as Restaurant & { timezone?: string }).timezone
  const [orders, setOrders] = useState<Ord[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('active')
  const [range, setRange] = useState('today')
  const [q, setQ] = useState('')
  const [sound, setSound] = useState(false)
  const seen = useRef<Set<string> | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const soundOn = useRef(false)
  soundOn.current = sound

  const load = useCallback(async () => {
    let query = supabase.from('orders').select('id,order_no,daily_no,table_name,status,payment_status,note,total,created_at,order_items(id,item_name,unit_price,quantity,line_total)').eq('restaurant_id', r.id).order('created_at', { ascending: false }).limit(300)
    if (range !== 'all') {
      const d = new Date()
      if (range === 'today') d.setHours(0, 0, 0, 0); else d.setDate(d.getDate() - 7)
      query = query.gte('created_at', d.toISOString())
    }
    const { data, error } = await query
    if (error) { note('err', error.message); setLoading(false); return }
    const rows = data as unknown as Ord[]
    const fresh = rows.filter(o => o.status === 'new').map(o => o.id)
    if (seen.current && fresh.some(id => !seen.current!.has(id)) && soundOn.current && ctx.current) beep(ctx.current)
    seen.current = new Set(rows.map(o => o.id))
    setOrders(rows); setLoading(false)
  }, [r.id, range])

  useEffect(() => { seen.current = null }, [range])
  useEffect(() => {
    load()
    const poll = window.setInterval(load, 15000)
    const ch = supabase.channel('orders-' + r.id).on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${r.id}` }, () => { load() }).subscribe()
    return () => { window.clearInterval(poll); supabase.removeChannel(ch) }
  }, [load, r.id])

  async function act(p: PromiseLike<{ error: { message: string } | null }>, ok: string) {
    const { error } = await p
    if (error) { note('err', error.message); return }
    note('ok', ok); await load()
  }
  const setStatus = (o: Ord, to: string) => act(supabase.rpc('set_order_status', { oid: o.id, ns: to }), 'Order updated')
  const setPaid = (o: Ord, paid: boolean) => act(supabase.rpc('set_payment', { oid: o.id, ps: paid ? 'paid' : 'unpaid' }), 'Payment updated')
  function toggleSound() {
    if (!sound) {
      try { ctx.current = ctx.current ?? new AudioContext(); void ctx.current.resume(); beep(ctx.current) } catch { note('err', 'Sound is not supported on this device.'); return }
    }
    setSound(s => !s)
  }

  const term = q.trim().toLowerCase()
  const shown = orders.filter(o => {
    const f = filter === 'all' || (filter === 'active' ? ACTIVE.includes(o.status) : filter === 'done' ? o.status === 'completed' : ['rejected', 'cancelled'].includes(o.status))
    return f && (!term || String(o.daily_no ?? o.order_no) === term || o.table_name.toLowerCase().includes(term))
  })
  const newCount = orders.filter(o => o.status === 'new').length

  return (
    <div className="space-y-3">
      {newCount > 0 && <div className="bg-olive text-white rounded-xl px-4 py-2 text-sm font-semibold">{newCount} new order{newCount > 1 ? 's' : ''} waiting</div>}
      <div className="flex flex-wrap gap-2">
        {[['active', 'Active'], ['done', 'Completed'], ['closed', 'Rejected / cancelled'], ['all', 'All']].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1.5 rounded-full text-sm border ${filter === k ? 'bg-olive text-white border-olive' : 'bg-white border-line'}`}>{l}</button>))}
      </div>
      <div className="flex gap-2">
        <select className={inp} value={range} onChange={e => setRange(e.target.value)}><option value="today">Today</option><option value="week">Last 7 days</option><option value="all">All time (latest 300)</option></select>
        <input className={inp} placeholder="Order no. or table" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <button className={btn2} onClick={toggleSound}>{sound ? 'Sound on' : 'Sound off'}</button>
      {loading && <p className="text-sm text-mute">Loading orders…</p>}
      {!loading && shown.length === 0 && <p className="text-sm text-mute">No orders here.</p>}
      {shown.map(o => <OrderCard key={o.id} o={o} tz={tz} onStatus={setStatus} onPaid={setPaid} />)}
    </div>)
}
// end
