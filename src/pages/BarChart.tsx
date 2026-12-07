import { money } from '../lib/order'

export default function BarChart({ data }: { data: { day: string; revenue: number; orders: number }[] }) {
  const max = Math.max(1, ...data.map(d => Number(d.revenue)))
  return (
    <div className="space-y-1.5">
      {data.map(d => (
        <div key={d.day} className="flex items-center gap-2 text-xs">
          <span className="w-12 shrink-0 text-mute tabular-nums">{d.day.slice(5)}</span>
          <div className="flex-1 bg-ivory rounded-full h-4 overflow-hidden"><div className="h-full bg-olive rounded-full transition-all" style={{ width: `${(Number(d.revenue) / max) * 100}%` }} /></div>
          <span className="w-28 shrink-0 text-right tabular-nums">{money(d.revenue)} · {d.orders}</span>
        </div>))}
    </div>)
}
// end
