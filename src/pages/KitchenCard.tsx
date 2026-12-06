export type KOrder = { id: string; order_no: number; table_name: string; status: string; note: string | null; created_at: string; items: { name: string; qty: number }[] }
export type St = 'new' | 'accepted' | 'preparing' | 'ready'
export const ORDER: St[] = ['new', 'accepted', 'preparing', 'ready']
export const COL: Record<St, { label: string; strip: string; dot: string; action?: { to: string; label: string } }> = {
  new: { label: 'New', strip: 'border-l-olive', dot: 'bg-olive', action: { to: 'accepted', label: 'Accept order' } },
  accepted: { label: 'Accepted', strip: 'border-l-sky-500', dot: 'bg-sky-500', action: { to: 'preparing', label: 'Start preparing' } },
  preparing: { label: 'Preparing', strip: 'border-l-amber-500', dot: 'bg-amber-500', action: { to: 'ready', label: 'Mark ready' } },
  ready: { label: 'Ready', strip: 'border-l-green-600', dot: 'bg-green-600' },
}
const primary = 'flex-1 rounded-xl bg-olive text-white py-4 text-xl font-semibold transition active:scale-[0.98] disabled:opacity-50'
const rejectBtn = 'rounded-xl border border-red-200 bg-white text-red-700 px-5 py-4 text-lg font-semibold transition active:scale-[0.98] disabled:opacity-50'

type Props = { o: KOrder; tab: St; tick: number; busy: boolean; onAct: (o: KOrder, to: string) => void }

export default function KitchenCard({ o, tab, tick, busy, onAct }: Props) {
  const age = Math.max(0, Math.floor((tick - new Date(o.created_at).getTime()) / 60000))
  const act = COL[tab].action
  return (
    <article className={`card-in bg-white rounded-2xl border border-line border-l-8 ${COL[tab].strip} shadow-sm p-4 space-y-3`}>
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
          <button disabled={busy} className={primary} onClick={() => onAct(o, act.to)}>{act.label}</button>
          {tab === 'new' && <button disabled={busy} className={rejectBtn} onClick={() => onAct(o, 'rejected')}>Reject</button>}
        </div>)}
      {tab === 'ready' && <p className="text-center text-green-700 font-semibold text-lg">Ready for pickup</p>}
    </article>)
}
// end
