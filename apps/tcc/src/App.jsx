import { createContext, useContext, useEffect, useState } from 'react'
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom'
import { supabase, configurado } from './supabase.js'
import Login from './pages/Login.jsx'
import Painel from './pages/Painel.jsx'
import DefesaEditor from './pages/DefesaEditor.jsx'
import Avaliar from './pages/Avaliar.jsx'
import Documento from './pages/Documento.jsx'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

export default function App() {
  const [session, setSession] = useState(undefined)
  const [isAdmin, setIsAdmin] = useState(false)
  const loc = useLocation()

  useEffect(() => {
    if (!configurado) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) { setIsAdmin(false); return }
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(Boolean(data)))
  }, [session])

  if (!configurado) return <div className="container"><div className="card erro">
    Falta configurar a variável <code>TCC_SUPABASE_ANON_KEY</code> na Vercel (veja apps/tcc/LEIAME.md).</div></div>
  if (session === undefined) return <div className="container"><p className="muted">Carregando…</p></div>

  const email = session?.user?.email
  const doc = loc.pathname.startsWith('/doc/')

  return (
    <AuthCtx.Provider value={{ session, email, isAdmin }}>
      {!doc && (
        <header className="topo no-print">
          <Link to="/" className="marca"><span className="logo">IFS</span> Avaliação de TCC</Link>
          {session && <div className="usuario">
            <span>{email}{isAdmin && <b className="tag">coordenação</b>}</span>
            <button className="btn-link" onClick={() => supabase.auth.signOut()}>Sair</button>
          </div>}
        </header>
      )}
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/" /> : <Login />} />
        <Route path="/" element={session ? <Painel /> : <Navigate to="/login" />} />
        <Route path="/defesa/:id" element={session ? <DefesaEditor /> : <Navigate to="/login" />} />
        <Route path="/nova" element={session ? <DefesaEditor nova /> : <Navigate to="/login" />} />
        <Route path="/avaliar/:membroId" element={session ? <Avaliar /> : <Navigate to="/login" />} />
        <Route path="/doc/:tipo/:id" element={session ? <Documento /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </AuthCtx.Provider>
  )
}
