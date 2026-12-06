import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { money } from '../lib/order'

type Ord = { order_no: number; status: string; total: number; note: string | null; items: { name: string; qty: number; price: number; line: number }[] }
const LABEL: Record<string, string> = { new: 'Order received', accepted: 'Accepted', preparing: 'Being prepared', ready: 'Ready', completed: 'Completed', rejected: 'The restaurant could not accept this order', cancelled: 'Cancelled' }
const STEPS = ['new', 'accepted', 'preparing', 'ready', 'completed']
const DONE = ['completed', 'rejected', 'cancelled']

export default function OrderStatus() {
  const { token = '', id = '' } = useParams()
  const [o, setO] = useState<Ord | null>(null)
  const [state, setState] = useState<'loading' | 'missing' | 'ok'>('loading')

  useEffect(() => {
    let stop = false
    let timer: number | undefined
    async function poll() {
      const { data, error } = await supabase.rpc('get_order', { oid: id, t: token })
      if (stop) return
      if (error && error.message.includes('uuid')) { setState('missing'); return }
      if (!error && !data) { setState('missing'); return }
      if (!error && data) {
        setO(data as Ord); setState('ok')
        if (DONE.includes((data as Ord).status)) return
      }
      timer = window.setTimeout(poll, 8000)
    }
    poll()
    return () => { stop = true; if (timer) window.clearTimeout(timer) }
  }, [id, token])

  if (state === 'loading') return <p className="p-10 text-center text-mute">Loading your order…</p>
  if (state === 'missing' || !o) return <p className="p-10 text-center text-mute">Order not found.</p>
  const step = STEPS.indexOf(o.status)

  return (
    <div className="max-w-xl mx-auto p-4 space-y-4">
      <div className="bg-white border border-line rounded-2xl p-5 text-center space-y-2 shadow-sm">
        <p className="text-mute text-sm">Order number</p>
        <p className="font-serif text-5xl font-bold text-olive">{o.order_no}</p>
        <p className="font-semibold">{LABEL[o.status] ?? o.status}</p>
        {step >= 0 && <div className="flex gap-1 pt-2">{STEPS.map((s, i) => <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-olive' : 'bg-line'}`} />)}</div>}
        <p className="text-xs text-mute pt-1">This page updates by itself.</p>
      </div>
      <div className="bg-white border border-line rounded-2xl p-4 space-y-2">
        {o.items.map((i, n) => <div key={n} className="flex justify-between text-sm"><span>{i.qty} × {i.name}</span><span>{money(i.line)}</span></div>)}
        {o.note && <p className="text-xs text-mute pt-1">Note: {o.note}</p>}
        <div className="flex justify-between font-semibold border-t border-line pt-2"><span>Total</span><span>{money(o.total)}</span></div>
        <p className="text-xs text-mute">Pay at the counter or to the staff.</p>
      </div>
      <Link to={`/t/${token}`} className="block text-center text-olive underline text-sm">Back to the menu</Link>
    </div>)
}
// end
