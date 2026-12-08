import { btn, btn2 } from '../lib/ui'
import { money } from '../lib/order'
import { Toggle } from '../lib/Icons'

export type OItem = { id: string; item_name: string; unit_price: number; quantity: number; line_total: number }
export type Ord = { id: string; order_no: number; daily_no: number | null; table_name: string; status: string; payment_status: string; note: string | null; total: number; created_at: string; order_items: OItem[] }

export const ACTIVE = ['new', 'accepted', 'preparing', 'ready']
const NEXT: Record<string, { to: string; label: string }[]> = {
  new: [{ to: 'accepted', label: 'Accept' }, { to: 'rejected', label: 'Reject' }],
  accepted: [{ to: 'preparing', label: 'Start preparing' }],
  preparing: [{ to: 'ready', label: 'Mark ready' }],
  ready: [{ to: 'completed', label: 'Complete' }],
}
const LABEL: Record<string, string> = { new: 'New', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', completed: 'Completed', rejected: 'Rejected', cancelled: 'Cancelled' }

function when(iso: string, tz?: string) {
  try { return new Date(iso).toLocaleString([], { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }) } catch { return new Date(iso).toLocaleString() }
}

type Props = { o: Ord; tz?: string; onStatus: (o: Ord, to: string) => void; onPaid: (o: Ord, paid: boolean) => void }

export default function OrderCard({ o, tz, onStatus, onPaid }: Props) {
  const paid = o.payment_status === 'paid'
  const closed = o.status === 'rejected' || o.status === 'cancelled'
  return (
    <div className={`bg-white rounded-xl p-3 space-y-2 border ${o.status === 'new' ? 'border-olive border-2' : 'border-line'}`}>
      <div className="flex justify-between items-start gap-2">
        <div><p className="font-semibold">#{o.daily_no ?? o.order_no} · {o.table_name}</p><p className="text-xs text-mute">{when(o.created_at, tz)}</p></div>
        <span className="text-xs border border-line rounded-full px-2 py-0.5">{LABEL[o.status] ?? o.status}</span>
      </div>
      <div className="text-sm space-y-0.5">{o.order_items.map(i => <div key={i.id} className="flex justify-between"><span>{i.quantity} × {i.item_name}</span><span>{money(i.line_total)}</span></div>)}</div>
      {o.note && <p className="text-sm bg-ivory rounded-lg px-2 py-1">Note: {o.note}</p>}
      <div className="flex justify-between font-semibold"><span>Total</span><span>{money(o.total)}</span></div>
      <div className="flex flex-wrap gap-2 items-center">
        {(NEXT[o.status] ?? []).map(n => <button key={n.to} className={n.to === 'rejected' ? btn2 + ' text-red-700' : btn} onClick={() => onStatus(o, n.to)}>{n.label}</button>)}
        {ACTIVE.includes(o.status) && o.status !== 'new' && <button className={btn2 + ' text-red-700'} onClick={() => { if (window.confirm(`Cancel order #${o.daily_no ?? o.order_no}?`)) onStatus(o, 'cancelled') }}>Cancel</button>}
      </div>
      {!closed && (
        <div className="flex items-center gap-3 text-sm text-mute pt-1">
          <Toggle on={paid} label="Paid" onChange={v => onPaid(o, v)} />
          <span className={paid ? 'text-olive font-semibold' : ''}>{paid ? 'Paid' : 'Not paid'}</span>
        </div>)}
    </div>)
}
// end
