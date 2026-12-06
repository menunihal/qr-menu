 import { supabase } from './supabase'
import { CURRENCY, type Category, type Item, type Restaurant } from './types'

export type TableInfo = { table_id: string; table_name: string; restaurant_name: string; public_slug: string; pin_required: boolean }
export type CartLine = { id: string; qty: number }
export type StoredOrder = { id: string; at: number }
export const money = (n: number) => `${CURRENCY}${Number(n).toLocaleString()}`

export async function getTable(token: string): Promise<TableInfo | null> {
  const { data, error } = await supabase.rpc('get_table_by_token', { t: token })
  if (error || !Array.isArray(data) || data.length === 0) return null
  return data[0] as TableInfo
}

export async function loadMenu(slug: string) {
  const { data: rest, error } = await supabase.from('restaurants').select('*').eq('public_slug', slug).maybeSingle()
  if (error || !rest) throw new Error('Could not load the menu')
  const [c, i] = await Promise.all([
    supabase.from('categories').select('*').eq('restaurant_id', rest.id).order('display_order'),
    supabase.from('menu_items').select('*').eq('restaurant_id', rest.id).order('display_order')])
  if (c.error || i.error) throw new Error('Could not load the menu')
  return { restaurant: rest as Restaurant, cats: c.data as Category[], items: i.data as Item[] }
}

export function loadCart(token: string): CartLine[] {
  try {
    const s = sessionStorage.getItem('cart:' + token)
    const v = s ? JSON.parse(s) : []
    return Array.isArray(v) ? v.filter((l: CartLine) => typeof l.id === 'string' && Number.isInteger(l.qty) && l.qty > 0 && l.qty <= 50) : []
  } catch { return [] }
}

export function saveCart(token: string, c: CartLine[]) {
  try { sessionStorage.setItem('cart:' + token, JSON.stringify(c)) } catch { /* ignore */ }
}

const KEEP_MS = 12 * 3600 * 1000

export function getOrders(token: string): StoredOrder[] {
  try {
    const v = JSON.parse(localStorage.getItem('orders:' + token) || '[]')
    if (!Array.isArray(v)) return []
    return v.filter((o: StoredOrder) => typeof o.id === 'string' && typeof o.at === 'number' && Date.now() - o.at < KEEP_MS).slice(0, 5)
  } catch { return [] }
}

export function rememberOrder(token: string, id: string) {
  try {
    const list = [{ id, at: Date.now() }, ...getOrders(token).filter(o => o.id !== id)].slice(0, 5)
    localStorage.setItem('orders:' + token, JSON.stringify(list))
  } catch { /* ignore */ }
}

const pins: Record<string, string> = {}
export const getPin = (t: string): string | null => pins[t] ?? null
export const cachePin = (t: string, p: string) => { pins[t] = p }
// end
