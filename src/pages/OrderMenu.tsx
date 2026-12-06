import { useCallback, useEffect, useState } from 'react'
import Dot from '../lib/Dot'
import { loadMenu, loadCart, saveCart, money, type CartLine, type TableInfo } from '../lib/order'
import type { Restaurant, Category, Item } from '../lib/types'
import DishSheet from './DishSheet'
import CartSheet from './CartSheet'
import MyOrders from './MyOrders'

export default function OrderMenu({ token, info, pin }: { token: string; info: TableInfo; pin: string | null }) {
  const [data, setData] = useState<{ restaurant: Restaurant; cats: Category[]; items: Item[] } | null>(null)
  const [err, setErr] = useState(false)
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [cart, setCart] = useState<CartLine[]>(() => loadCart(token))
  const [sel, setSel] = useState<Item | null>(null)
  const [showCart, setShowCart] = useState(false)

  const reload = useCallback(async () => {
    try { setData(await loadMenu(info.public_slug)); setErr(false) } catch { setErr(true) }
  }, [info.public_slug])
  useEffect(() => { reload() }, [reload])

  if (err && !data) return <p className="p-10 text-center text-mute">We couldn't load the menu. Please reload.</p>
  if (!data) return <p className="p-10 text-center text-mute">Loading menu…</p>

  const { restaurant: r, cats, items } = data
  const byId = new Map(items.map(i => [i.id, i]))
  const count = cart.reduce((n, l) => n + l.qty, 0)
  const total = cart.reduce((n, l) => { const it = byId.get(l.id); return n + (it && it.is_available ? Number(it.price) * l.qty : 0) }, 0)
  const term = q.trim().toLowerCase()
  const shown = cats.filter(c => cat === 'all' || c.id === cat)
    .map(c => ({ c, list: items.filter(i => i.category_id === c.id && (!term || i.food_name.toLowerCase().includes(term))) }))
    .filter(x => x.list.length > 0)
  const qtyOf = (id: string) => cart.find(l => l.id === id)?.qty ?? 0

  function add(item: Item, qty: number) {
    const next = cart.some(l => l.id === item.id)
      ? cart.map(l => l.id === item.id ? { ...l, qty: Math.min(50, l.qty + qty) } : l)
      : [...cart, { id: item.id, qty }]
    setCart(next); saveCart(token, next); setSel(null)
  }
  async function openCart() { await reload(); setShowCart(true) }

  return (
    <div className="max-w-xl mx-auto pb-28">
      <div className="px-4 pt-5">
        <h1 className="font-serif text-3xl font-bold">{r.restaurant_name}</h1>
        <p className="text-olive text-sm font-semibold mt-1">{info.table_name}</p>
      </div>
      <div className="sticky top-0 z-10 bg-ivory pt-3 pb-2">
        <MyOrders token={token} />
        <div className="px-4"><input type="search" placeholder="Search dishes" value={q} onChange={e => setQ(e.target.value)} className="w-full bg-white border border-line rounded-full px-4 py-2.5 text-sm outline-none" /></div>
        <div className="flex gap-2 px-4 mt-3 overflow-x-auto [scrollbar-width:none]">
          {[{ id: 'all', category_name: 'All' }, ...cats].map(c => (
            <button key={c.id} onClick={() => setCat(c.id)} className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap border ${cat === c.id ? 'bg-olive text-white border-olive' : 'bg-white border-line'}`}>{c.category_name}</button>))}
        </div>
      </div>
      <main className="px-4 mt-2 space-y-6">
        {shown.length === 0 && <p className="text-center text-mute py-10">No dishes found.</p>}
        {shown.map(({ c, list }) => (
          <section key={c.id}>
            <h2 className="font-serif text-2xl font-bold mb-3">{c.category_name}</h2>
            <div className="space-y-3">
              {list.map(i => (
                <div key={i.id} role="button" tabIndex={0} onClick={() => setSel(i)} onKeyDown={e => { if (e.key === 'Enter') setSel(i) }} className={`cursor-pointer bg-white border border-line rounded-2xl p-3 flex gap-3 shadow-sm ${i.is_available ? '' : 'opacity-60'}`}>
                  <div className="w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-ivory flex items-center justify-center text-2xl text-olive font-serif">
                    {i.image_url ? <img src={i.image_url} alt={i.food_name} loading="lazy" decoding="async" className="w-full h-full object-cover" onError={e => { e.currentTarget.style.display = 'none' }} /> : i.food_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2"><h3 className="font-semibold leading-tight">{i.food_name}</h3><Dot veg={i.food_type === 'veg'} /></div>
                    {i.description && <p className="text-sm text-mute mt-1 line-clamp-2">{i.description}</p>}
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-semibold text-olive">{money(i.price)}</span>
                      {!i.is_available ? <span className="text-xs text-mute border border-line rounded-full px-2 py-0.5">Currently unavailable</span> : qtyOf(i.id) > 0 && <span className="text-xs bg-olive text-white rounded-full px-2 py-0.5">× {qtyOf(i.id)} in cart</span>}
                    </div>
                  </div>
                </div>))}
            </div>
          </section>))}
      </main>
      {count > 0 && (
        <div className="fixed bottom-0 inset-x-0 bg-ivory border-t border-line p-3" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}>
          <button className="block w-full max-w-xl mx-auto bg-olive text-white rounded-xl py-3 font-semibold" onClick={openCart}>View cart · {count} item{count > 1 ? 's' : ''} · {money(total)}</button>
        </div>)}
      {sel && <DishSheet item={sel} onClose={() => setSel(null)} onAdd={n => add(sel, n)} />}
      {showCart && <CartSheet token={token} info={info} pin={pin} items={items} cart={cart} setCart={setCart} onClose={() => setShowCart(false)} onChanged={reload} />}
    </div>)
}
// end
