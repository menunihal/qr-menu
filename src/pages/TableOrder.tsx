import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getTable, getPin, cachePin, type TableInfo } from '../lib/order'
import PinGate from './PinGate'
import OrderMenu from './OrderMenu'
import MyOrders from './MyOrders'

export default function TableOrder() {
  const { token = '' } = useParams()
  const [state, setState] = useState<'loading' | 'invalid' | 'ok'>('loading')
  const [info, setInfo] = useState<TableInfo | null>(null)
  const [pin, setPin] = useState<string | null>(() => getPin(token))

  useEffect(() => {
    getTable(token).then(t => { setInfo(t); setState(t ? 'ok' : 'invalid') })
  }, [token])

  if (state === 'loading') return <p className="p-10 text-center text-mute">Loading…</p>
  if (state === 'invalid' || !info) return <p className="p-10 text-center text-mute">This table link is not valid. Please ask the staff for help.</p>
  if (info.pin_required && pin === null) {
    return (
      <div>
        <MyOrders token={token} />
        <PinGate token={token} info={info} onOk={p => { cachePin(token, p); setPin(p) }} />
      </div>)
  }
  return <OrderMenu token={token} info={info} pin={info.pin_required ? pin : null} />
}
// end
