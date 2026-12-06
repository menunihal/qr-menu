import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { btn, inp } from '../lib/ui'
import type { TableInfo } from '../lib/order'

export default function PinGate({ token, info, onOk }: { token: string; info: TableInfo; onOk: (pin: string) => void }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!/^[0-9]{4,6}$/.test(pin)) { setErr('Enter the 4 to 6 digit PIN.'); return }
    setBusy(true); setErr('')
    const { data, error } = await supabase.rpc('check_table_pin', { t: token, p: pin })
    setBusy(false)
    if (error) { setErr(error.message.includes('Too many') ? 'Too many wrong PINs. Please wait a few minutes.' : 'Something went wrong. Please try again.'); return }
    if (data === true) onOk(pin); else setErr('Wrong PIN. Please ask the waiter.')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border border-line rounded-2xl p-6 space-y-4 shadow-sm text-center">
        <h1 className="font-serif text-3xl font-bold">{info.restaurant_name}</h1>
        <p className="text-mute text-sm">{info.table_name}. Enter the table PIN. Ask the waiter if you don't have it.</p>
        <input className={inp + ' text-center text-xl tracking-widest'} inputMode="numeric" autoComplete="off" maxLength={6} placeholder="PIN" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} />
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button disabled={busy} className={btn + ' w-full'}>{busy ? 'Checking…' : 'Continue'}</button>
      </form>
    </div>)
}
// end
