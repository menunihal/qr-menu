import { useEffect, useState } from 'react'
import Dot from '../lib/Dot'
import { btn, btn2 } from '../lib/ui'
import { money } from '../lib/order'
import type { Item } from '../lib/types'

export default function DishSheet({ item, onClose, onAdd }: { item: Item; onClose: () => void; onAdd: (qty: number) => void }) {
  const [qty, setQty] = useState(1)
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-label={item.food_name}>
      <button onClick={onClose} aria-label="Close" className="mb-3 w-11 h-11 rounded-full bg-ink/80 text-white text-xl flex items-center justify-center">✕</button>
      <div onClick={e => e.stopPropagation()} className="w-full max-w-xl max-h-[85vh] overflow-y-auto bg-white rounded-t-3xl" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        {item.image_url && !broken
          ? <img src={item.image_url} alt={item.food_name} onError={() => setBroken(true)} className="w-full aspect-[4/3] object-cover" />
          : <div className="w-full h-40 bg-ivory flex items-center justify-center font-serif text-6xl text-olive">{item.food_name[0]}</div>}
        <div className="p-5 space-y-3">
          <Dot veg={item.food_type === 'veg'} />
          <h2 className="font-serif text-2xl font-bold">{item.food_name}</h2>
          <p className="font-semibold text-olive">{money(item.price)}</p>
          {item.description && <p className="text-mute leading-relaxed">{item.description}</p>}
          {!item.is_available && <p className="inline-block text-xs text-mute border border-line rounded-full px-2 py-0.5">Currently unavailable</p>}
          <div className="flex items-center gap-3 pt-2">
            <div className="flex items-center gap-3">
              <button className={btn2} onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
              <span className="w-6 text-center font-semibold">{qty}</span>
              <button className={btn2} onClick={() => setQty(q => Math.min(50, q + 1))}>+</button>
            </div>
            <button className={btn + ' flex-1 py-3'} disabled={!item.is_available} onClick={() => onAdd(qty)}>Add {qty} · {money(Number(item.price) * qty)}</button>
          </div>
        </div>
      </div>
    </div>)
}
// end
