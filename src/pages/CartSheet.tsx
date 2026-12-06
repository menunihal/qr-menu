import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { saveCart,rememberOrder, money, type CartLine, type TableInfo } from '../lib/order'
import { btn, btn2, inp } from '../lib/ui'
import type { Item } from '../lib/types'

type Props = { token: string; info: TableInfo; pin: string | null; items: Item[]; cart: CartLine[]; setCart: (c: CartLine[]) => void; onClose: () => void; onChanged: () => Promise<void> }

export default function CartSheet({ token, info, pin, items, cart, setCart, onClose, onChanged }: Props) {
  const nav = useNavigate()
  const key = useRef(crypto.randomUUID())
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const lines = cart.map(l => ({ ...l, item: items.find(i => i.id === l.id) }))
  const bad = lines.some(l => !l.item || !l.item.is_available)
  const total = lines.reduce((s, l) => s + (l.item && l.item.is_available ? Number(l.item.price) * l.qty : 0), 0)

  const update = (c: CartLine[]) => { key.current = crypto.randomUUID(); setCart(c); saveCart(token, c) }
  const change = (id: string, d: number) => update(cart.map(l => l.id === id ? { ...l, qty: Math.min(50, Math.max(1, l.qty + d)) } : l))
  const remove = (id: string) => update(cart.filter(l => l.id !== id))

  async function place() {
    if (bad || lines.length === 0 || busy) return
    setBusy(true); setMsg('')
    const { data, error } = await supabase.rpc('place_order', { t: token, p: pin, its: cart.map(l => ({ id: l.id, qty: l.qty })), nt: note, idem: key.current })
    setBusy(false)
    if (error || !data) { setMsg('Could not place the order. Check your connection and try again.'); return }
    if (data.ok !== true) {
      const e = String(data.error || '')
      if (e.includes('unavailable')) { await onChanged(); setMsg('Some items changed. Please review your cart.') }
      else if (e.includes('PIN')) setMsg('The table PIN is no longer valid. Please reload the page.')
      else setMsg(e || 'Could not place the order.')
      return
    }
    saveCart(token, []); setCart([])
    rememberOrder(token, String(data.order_id))
    nav(`/t/${token}/order/${data.order_id}`)
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-label="Your order">
      <div onClick={e => e.stopPropagation()} className="w-full max-w-xl mx-auto max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl p-5 space-y-4" style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}>
        <div className="flex items-center justify-between"><h2 className="font-serif text-2xl font-bold">Your order · {info.table_name}</h2><button className={btn2} onClick={onClose}>Close</button></div>
        {lines.length === 0 && <p className="text-mute text-sm">Your cart is empty.</p>}
        {lines.map(l => (
          <div key={l.id} className="flex gap-3 items-center border-b border-line pb-3">
            <div className="w-14 h-14 rounded-lg bg-ivory overflow-hidden shrink-0">{l.item?.image_url && <img src={l.item.image_url} alt="" className="w-full h-full object-cover" />}</div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{l.item ? l.item.food_name : 'Item no longer available'}</p>
              {l.item && l.item.is_available ? <p className="text-xs text-mute">{money(l.item.price)} each · {money(Number(l.item.price) * l.qty)}</p> : <p className="text-xs text-red-700">Unavailable. Please remove it.</p>}
            </div>
            <div className="flex items-center gap-2">
              <button className={btn2} onClick={() => change(l.id, -1)}>−</button>
              <span className="w-5 text-center">{l.qty}</span>
              <button className={btn2} onClick={() => change(l.id, 1)}>+</button>
            </div>
            <button className="text-red-700 text-sm" onClick={() => remove(l.id)}>Remove</button>
          </div>))}
        <textarea className={inp} rows={2} maxLength={300} placeholder="Special instructions (optional)" value={note} onChange={e => setNote(e.target.value)} />
        <div className="flex justify-between font-semibold"><span>Total</span><span>{money(total)}</span></div>
        <p className="text-xs text-mute">Pay at the counter or to the staff. The final total is confirmed when you place the order.</p>
        {msg && <p className="text-sm text-red-700">{msg}</p>}
        <button className={btn + ' w-full py-3'} disabled={busy || bad || lines.length === 0} onClick={place}>{busy ? 'Placing…' : 'Place order'}</button>
      </div>
    </div>)
}
// end
