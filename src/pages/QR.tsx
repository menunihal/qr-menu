import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { btn } from '../lib/ui'
import type { Restaurant } from '../lib/types'

export default function QR({ r }: { r: Restaurant }) {
  const url = `${window.location.origin}/menu/${r.public_slug}`
  const [src, setSrc] = useState('')
  useEffect(() => { QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#252525', light: '#ffffff' } }).then(setSrc) }, [url])
  return (
    <div className="bg-white border border-line rounded-2xl p-4 text-center space-y-3">
      {src ? <img src={src} alt="Menu QR code" className="w-64 h-64 mx-auto" /> : <p className="text-mute">Generating…</p>}
      <p className="text-sm text-mute break-all">{url}</p>
      <p className="text-xs text-mute">This QR code never changes when you edit the menu.</p>
      {src && <a className={btn + ' inline-block'} href={src} download={`${r.public_slug}-menu-qr.png`}>Download PNG</a>}
    </div>)
}
// end
