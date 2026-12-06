import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getOrders } from '../lib/order'

type Row = { id: string; no?: number; status?: string }
const LABEL: Record<string, string> = { new: 'Received', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', completed: 'Completed', rejected: 'Not accepted', cancelled: 'Cancelled' }
const DONE = ['completed', 'rejected', 'cancelled']

export default function MyOrders({ token }: { token: string }) {
  const [rows, setRows] = useState<Row[]>([])

  useEffect(() => {
    let stop = false
    let timer: number | undefined
    async function poll() {
      const stored = getOrders(token)
      const res: Row[] = await Promise.all(stored.map(async s => {
        const { data } = await supabase.rpc('get_order', { oid: s.id, t: token })
        return { id: s.id, no: data?.order_no, status: data?.status }
      }))
      if (stop) return
      setRows(res)
      if (res.some(r => r.status && !DONE.includes(r.status))) timer = window.setTimeout(poll, 10000)
    }
    poll()
    return () => { stop = true; if (timer) window.clearTimeout(timer) }
  }, [token])

  const shown = rows.filter(r => r.status)
  if (shown.length === 0) return null
  return (
    <div className="px-4 pt-4 max-w-xl mx-auto">
      <div className="bg-white border border-line rounded-2xl p-3 shadow-sm space-y-2">
        <p className="text-sm font-semibold">Your orders</p>
        {shown.map(r => (
          <Link key={r.id} to={`/t/${token}/order/${r.id}`} className="flex items-center justify-between rounded-xl bg-ivory px-3 py-2">
            <span className="font-semibold">Order #{r.no}</span>
            <span className="text-sm text-olive font-semibold">{LABEL[r.status!] ?? r.status} ›</span>
          </Link>))}
      </div>
    </div>)
}
// end
