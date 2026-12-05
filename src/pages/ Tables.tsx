import { useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { supabase } from '../lib/supabase'
import type { Restaurant } from '../lib/types'

type Tbl = { id: string; table_name: string; qr_token: string; pin_required: boolean; is_active: boolean }
type Note = (t: 'ok' | 'err', m: string) => void
const inp = 'w-full border border-line rounded-lg px-3 py-2 bg-white text-sm'
const btn = 'bg-olive text-white rounded-lg px-4 py-2 text-sm disabled:opacity-50'
const btn2 = 'border border-line rounded-lg px-3 py-2 text-sm bg-white'
const newToken = () => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '')

export default function Tables({ r, note }: { r: Restaurant; note: Note }) {
  const [list, setList] = useState<Tbl[]>([])
  const [cfg, setCfg] = useState({ ordering_enabled: false, require_table_pin: false })
  const [name, setName] = useState('')
  const [qr, setQr] = useState<{ name: string; src: string; url: string } | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [t, c] = await Promise.all([
      supabase.from('restaurant_tables').select('id,table_name,qr_token,pin_required,is_active').eq('restaurant_id', r.id).is('archived_at', null),
      supabase.from('restaurants').select('ordering_enabled,require_table_pin').eq('id', r.id).single()])
    if (t.error || c.error) { note('err', (t.error || c.error)!.message); setLoading(false); return }
    const rows = (t.data as Tbl[]).sort((a, b) => a.table_name.localeCompare(b.table_name, undefined, { numeric: true }))
    setList(rows); setCfg(c.data as { ordering_enabled: boolean; require_table_pin: boolean }); setLoading(false)
  }, [r.id])
  useEffect(() => { load() }, [load])

  async function act(p: PromiseLike<{ error: { message: string } | null }>, ok: string) {
    const { error } = await p
    if (error) { note('err', error.message); return false }
    note('ok', ok); await load(); return true
  }
  const urlFor = (t: Tbl) => `${window.location.origin}/t/${t.qr_token}`
  async function showQr(t: Tbl) {
    const url = urlFor(t)
    setQr({ name: t.table_name, url, src: await QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M' }) })
  }
  async function add() {
    if (!name.trim()) return
    if (await act(supabase.from('restaurant_tables').insert({ restaurant_id: r.id, table_name: name.trim() }), 'Table added')) setName('')
  }
  async function setPin(t: Tbl) {
    const pin = window.prompt(`New PIN for ${t.table_name} (4 to 6 digits)`)
    if (pin) await act(supabase.rpc('set_table_pin', { tid: t.id, pin }), 'PIN saved')
  }

  if (loading) return <p className="text-mute text-sm">Loading tables…</p>
  return (
    <div className="space-y-4">
      <div className="bg-white border border-line rounded-xl p-3 space-y-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cfg.ordering_enabled} onChange={e => act(supabase.from('restaurants').update({ ordering_enabled: e.target.checked }).eq('id', r.id), 'Setting saved')} />Ordering enabled</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cfg.require_table_pin} onChange={e => act(supabase.from('restaurants').update({ require_table_pin: e.target.checked }).eq('id', r.id), 'Setting saved')} />Require a PIN on every table</label>
      </div>
      <div className="flex gap-2"><input className={inp} placeholder="New table name, e.g. Table 01" value={name} onChange={e => setName(e.target.value)} /><button className={btn} onClick={add}>Add</button></div>
      {list.length === 0 && <p className="text-sm text-mute">No tables yet.</p>}
      {list.map(t => (
        <div key={t.id} className={`bg-white border border-line rounded-xl p-3 space-y-2 ${t.is_active ? '' : 'opacity-60'}`}>
          <p className="font-medium">{t.table_name}{!t.is_active && ' (inactive)'}</p>
          <div className="flex flex-wrap gap-2 text-sm items-center">
            <label className="flex items-center gap-1"><input type="checkbox" checked={t.is_active} onChange={e => act(supabase.from('restaurant_tables').update({ is_active: e.target.checked }).eq('id', t.id), 'Table updated')} />Active</label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={t.pin_required} onChange={e => act(supabase.from('restaurant_tables').update({ pin_required: e.target.checked }).eq('id', t.id), 'Table updated')} />PIN required</label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={btn2} onClick={() => showQr(t)}>QR code</button>
            <button className={btn2} onClick={() => setPin(t)}>Set PIN</button>
            <button className={btn2} onClick={() => { const n = window.prompt('Rename table', t.table_name); if (n && n.trim()) act(supabase.from('restaurant_tables').update({ table_name: n.trim() }).eq('id', t.id), 'Table renamed') }}>Rename</button>
            <button className={btn2} onClick={() => { if (window.confirm(`Make a new QR code for ${t.table_name}? The old printed QR code will stop working.`)) act(supabase.from('restaurant_tables').update({ qr_token: newToken() }).eq('id', t.id), 'New QR code created') }}>New QR</button>
            <button className={btn2 + ' text-red-700'} onClick={() => { if (window.confirm(`Archive ${t.table_name}? It disappears from this list, but its past orders are kept.`)) act(supabase.from('restaurant_tables').update({ archived_at: new Date().toISOString(), is_active: false }).eq('id', t.id), 'Table archived') }}>Archive</button>
          </div>
        </div>))}
      {qr && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setQr(null)}>
          <div className="bg-white rounded-2xl p-5 text-center space-y-3 max-w-xs" onClick={e => e.stopPropagation()}>
            <h3 className="font-serif text-xl font-bold">{qr.name}</h3>
            <img src={qr.src} alt="Table QR code" className="w-56 h-56 mx-auto" />
            <p className="text-xs text-mute break-all">{qr.url}</p>
            <a className={btn + ' inline-block'} href={qr.src} download={`${qr.name}-qr.png`}>Download PNG</a>
            <div><button className={btn2} onClick={() => setQr(null)}>Close</button></div>
          </div>
        </div>)}
    </div>)
}
