export const CURRENCY = '₹'
export type Restaurant = { id: string; restaurant_name: string; description: string | null; logo_url: string | null; cover_image_url: string | null; contact_phone: string | null; location: string | null; public_slug: string }
export type Category = { id: string; restaurant_id: string; category_name: string; display_order: number }
export type Item = { id: string; restaurant_id: string; category_id: string; food_name: string; description: string | null; price: number; image_url: string | null; food_type: 'veg' | 'non_veg'; is_available: boolean; display_order: number }
