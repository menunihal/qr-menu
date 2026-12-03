import { supabase } from './supabase'
async function resize(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('Image conversion failed'))), 'image/webp', 0.82))
}
export async function uploadImage(restaurantId: string, file: File, max = 1200): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.')
  const blob = await resize(file, max)
  const ext = blob.type === 'image/webp' ? 'webp' : 'png'
  const path = `${restaurantId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('menu-images').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw error
  return supabase.storage.from('menu-images').getPublicUrl(path).data.publicUrl
                                  }
