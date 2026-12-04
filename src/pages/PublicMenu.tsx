import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { CURRENCY, type Restaurant, type Category, type Item } from '../lib/types'

const Dot = ({ t }: { t: Item['food_type'] }) => {
  const c = t === 'veg' ? '#2e8b3d' : '#b3261e'
  return <span title={t === 'veg' ? 'Vegetarian' : 'Non-vegetarian'} className="inline-flex w-4 h-4 items-center justify-center rounded-[3px] border-[1.5px] shrink-0" style={{ borderColor: c }}><span className="w-2 h-2 rounded-full" style={{ background: c }} /></span>
}

function Detail({ i, onClose }: { i: Item; onClose: () => void }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-label={i.food_name}>
      <button onClick={onClose} aria-label="Close" className="mb-3 w-11 h-11 rounded-full bg-ink/80 text-white text-xl flex items-center justify-center">✕</button>
      <div onClick={e => e.stopPropagation()} className="w-full max-w-xl max-h-[85vh] overflow-y-auto bg-white rounded-t-3xl" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        {i.image_url && !broken
          ? <img src={i.image_url} alt={i.food_name} onError={() => setBroken(true)} className="w-full aspect-[4/3] object-cover" />
          : <div className="w-full h-40 bg-ivory flex items-center justify-center font-serif text-6xl text-olive">{i.food_name[0]}</div>}
        <div className="p-5 space-y-2">
          <Dot t={i.food_type} />
          <h2 className="font-serif text-2xl font-bold">{i.food_name}</h2>
          <p className="font-semibold text-olive">{CURRENCY}{Number(i.price).toLocaleString()}</p>
          {!i.is_available && <p className="inline-block text-xs text-mute border border-line rounded-full px-2 py-0.5">Currently unavailable</p>}
          {i.description && <p className="text-mute leading-relaxed">{i.description}</p>}
        </div>
      </div>
    </div>)
}

export default function PublicMenu() {
  const { slug } = useParams()
  const [state, setState] = useState<'loading' | 'error' | 'missing' | 'ok'>('loading')
  const [r, setR] = useState<Restaurant | null>(null)
  const [cats, setCats] = useState<Category[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [cat, setCat] = useState('all'); const [q, setQ] = useState('')
  const [sel, setSel] = useState<Item | null>(null)

  useEffect(() => {
    (async () => {
      setState('loading')
      const { data: rest, error } = await supabase.from('restaurants').select('*').eq('public_slug', slug).maybeSingle()
      if (error) return setState('error')
      if (!rest) return setState('missing')
      const [c, i] = await Promise.all([
        supabase.from('categories').select('*').eq('restaurant_id', rest.id).order('display_order'),
        supabase.from('menu_items').select('*').eq('restaurant_id', rest.id).order('display_order')])
      if (c.error || i.error) return setState('error')
      setR(rest as Restaurant); setCats(c.data as Category[]); setItems(i.data as Item[]); setState('ok')
    })()
  }, [slug])

  if (state === 'loading') return <p className="p-10 text-center text-mute">Loading menu…</p>
  if (state === 'error') return <p className="p-10 text-center text-mute">We couldn't load this menu. Please try again.</p>
  if (state === 'missing' || !r) return <p className="p-10 text-center text-mute">This menu doesn't exist.</p>

  const s = q.trim().toLowerCase()
  const shown = cats.filter(c => cat === 'all' || c.id === cat)
    .map(c => ({ c, list: items.filter(i => i.category_id === c.id && (!s || i.food_name.toLowerCase().includes(s))) }))
    .filter(x => x.list.length > 0 || (!s && cat !== 'all'))

  return (
    <div className="max-w-xl mx-auto pb-16">
      <div className="h-40 bg-olive/40 bg-cover bg-center" style={r.cover_image_url ? { backgroundImage: `url(${r.cover_image_url})` } : undefined} />
      <div className="px-4 -mt-10">
        <div className="w-20 h-20 rounded-full bg-white border border-line shadow-sm overflow-hidden flex items-center justify-center font-serif text-3xl font-bold text-olive">
          {r.logo_url ? <img src={r.logo_url} alt="" className="w-full h-full object-cover" /> : r.restaurant_name[0]}
        </div>
        <h1 className="font-serif text-3xl font-bold mt-3">{r.restaurant_name}</h1>
        {r.description && <p className="text-mute text-sm mt-1">{r.description}</p>}
        {(r.location || r.contact_phone) && <p className="text-mute text-xs mt-2">{[r.location, r.contact_phone].filter(Boolean).join(' · ')}</p>}
      </div>
      <div className="sticky top-0 z-10 bg-ivory pt-3 pb-2">
        <div className="px-4"><input type="search" placeholder="Search dishes" value={q} onChange={e => setQ(e.target.value)} className="w-full bg-white border border-line rounded-full px-4 py-2.5 text-sm outline-none" /></div>
        <div className="flex gap-2 px-4 mt-3 overflow-x-auto [scrollbar-width:none]">
          {[{ id: 'all', category_name: 'All' }, ...cats].map(c => (
            <button key={c.id} onClick={() => setCat(c.id)} className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap border ${cat === c.id ? 'bg-olive text-white border-olive' : 'bg-white border-line'}`}>{c.category_name}</button>))}
        </div>
      </div>
      <main className="px-4 mt-2 space-y-6">
        {shown.length === 0 && <p className="text-center text-mute py-10">{s ? `No dishes match “${q}”.` : 'This menu is empty.'}</p>}
        {shown.map(({ c, list }) => (
          <section key={c.id}>
            <h2 className="font-serif text-2xl font-bold mb-3">{c.category_name}</h2>
            <div className="space-y-3">
              {list.length === 0 && <p className="text-sm text-mute bg-white border border-line rounded-2xl p-4 text-center">No dishes in this category yet.</p>}
              {list.map(i => (
                <div key={i.id} role="button" tabIndex={0} onClick={() => setSel(i)} onKeyDown={e => { if (e.key === 'Enter') setSel(i) }} className={`cursor-pointer bg-white border border-line rounded-2xl p-3 flex gap-3 shadow-sm ${i.is_available ? '' : 'opacity-60'}`}>
                  <div className="w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-ivory flex items-center justify-center text-2xl text-olive font-serif">
                    {i.image_url ? <img src={i.image_url} alt={i.food_name} loading="lazy" decoding="async" className="w-full h-full object-cover" onError={e => { e.currentTarget.style.display = 'none' }} /> : i.food_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2"><h3 className="font-semibold leading-tight">{i.food_name}</h3><Dot t={i.food_type} /></div>
                    {i.description && <p className="text-sm text-mute mt-1 line-clamp-2">{i.description}</p>}
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-semibold text-olive">{CURRENCY}{Number(i.price).toLocaleString()}</span>
                      {!i.is_available && <span className="text-xs text-mute border border-line rounded-full px-2 py-0.5">Currently unavailable</span>}
                    </div>
                  </div>
                </div>))}
            </div>
          </section>))}
      </main>
      {sel && <Detail i={sel} onClose={() => setSel(null)} />}
    </div>)
    } 
