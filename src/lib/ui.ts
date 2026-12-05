import { supabase } from './supabase'

export type Run = (p: PromiseLike<{ error: { message: string } | null }>, ok: string) => Promise<boolean>
export type Note = (t: 'ok' | 'err', m: string) => void
export const inp = 'w-full border border-line rounded-lg px-3 py-2 bg-white text-sm'
export const btn = 'bg-olive text-white rounded-lg px-4 py-2 text-sm disabled:opacity-50'
export const btn2 = 'border border-line rounded-lg px-3 py-2 text-sm bg-white'
export const nextOrd = (l: { display_order: number }[]) => Math.max(0, ...l.map(x => x.display_order)) + 1

export async function swap(table: string, l: { id: string; display_order: number }[], i: number, d: number, run: Run) {
  const a = l[i], b = l[i + d]; if (!b) return
  const r1 = await supabase.from(table).update({ display_order: b.display_order }).eq('id', a.id)
  const r2 = await supabase.from(table).update({ display_order: a.display_order }).eq('id', b.id)
  await run(Promise.resolve(r1.error ? r1 : r2), 'Order updated')
}
// end
