import { useState } from 'react'
import { supabase } from '../supabase.js'

export default function Login() {
  const [email, setEmail] = useState('')
  const [estado, setEstado] = useState('idle') // idle | enviando | enviado | erro
  const [msg, setMsg] = useState('')

  async function enviar(e) {
    e.preventDefault()
    setEstado('enviando'); setMsg('')
    const em = email.trim().toLowerCase()
    const { data: ok, error: e1 } = await supabase.rpc('email_autorizado', { p_email: em })
    if (e1) { setEstado('erro'); setMsg(e1.message); return }
    if (!ok) { setEstado('erro'); setMsg('Este e-mail não está cadastrado em nenhuma banca. Confira com a coordenação do TCC.'); return }
    const { error } = await supabase.auth.signInWithOtp({ email: em, options: { emailRedirectTo: window.location.origin + '/tcc' } })
    if (error) { setEstado('erro'); setMsg(error.message); return }
    setEstado('enviado')
  }

  return (
    <div className="container estreito">
      <div className="card">
        <h1>Entrar</h1>
        <p className="muted">Use o e-mail em que você foi cadastrado(a) na banca. Enviaremos um link de acesso, sem senha.</p>
        {estado === 'enviado' ? (
          <div className="ok">Link enviado para <b>{email}</b>. Abra seu e-mail e clique no link para entrar (verifique também o spam).</div>
        ) : (
          <form onSubmit={enviar} className="pilha">
            <input type="email" required placeholder="seu.email@instituicao.br" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="btn" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Receber link de acesso'}</button>
            {estado === 'erro' && <div className="erro">{msg}</div>}
          </form>
        )}
      </div>
    </div>
  )
}
