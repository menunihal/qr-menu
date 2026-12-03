import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
export default function Login() {
  const nav = useNavigate()
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('')
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { if (data.session) nav('/admin') }) }, [nav])
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw })
    setBusy(false)
    if (error) setErr(error.message); else nav('/admin')
  }
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border border-line rounded-2xl p-6 space-y-4 shadow-sm">
        <h1 className="font-serif text-3xl font-bold">Staff sign in</h1>
        <input type="email" required placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full border border-line rounded-lg px-3 py-2" />
        <input type="password" required placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} className="w-full border border-line rounded-lg px-3 py-2" />
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="w-full bg-olive text-white rounded-lg py-2 disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>)
}
