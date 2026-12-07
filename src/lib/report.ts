import { supabase } from './supabase'

export type Summary = {
  from: string; to: string; timezone: string
  placed: number; completed: number; pending: number; cancelled: number
  paid: number; unpaid: number; refunded: number
  revenue: number; refund_amount: number; avg_order: number
  daily: { day: string; orders: number; revenue: number }[]
  best: { name: string; qty: number }[]
  least: { name: string; qty: number }[]
  tables: { name: string; orders: number }[]
  avg_wait_min: number | null; avg_prep_min: number | null; avg_total_min: number | null
}
export type Range = { preset: string; d1: string; d2: string }

export async function getSummary(rid: string, r: Range) {
  const { data, error } = await supabase.rpc('analytics_summary', { rid, preset: r.preset, d1: r.d1 || null, d2: r.d2 || null })
  if (error) throw new Error(error.message)
  return data as Summary
}

const cell = (v: unknown) => {
  let s = String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return '"' + s.replace(/"/g, '""') + '"'
}

export async function downloadCsv(rid: string, r: Range) {
  const { data, error } = await supabase.rpc('orders_export', { rid, preset: r.preset, d1: r.d1 || null, d2: r.d2 || null })
  if (error) throw new Error(error.message)
  const rows = data as Record<string, unknown>[]
  const head = ['order_no', 'date', 'table', 'status', 'payment', 'items', 'note', 'total']
  const csv = [head.join(','), ...rows.map(o => head.map(h => cell(o[h])).join(','))].join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url; a.download = `orders-${r.preset}.csv`; a.click()
  URL.revokeObjectURL(url)
}
// end
