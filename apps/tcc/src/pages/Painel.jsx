import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase.js'
import { useAuth } from '../App.jsx'
import { PAPEIS } from '../lib/criterios.js'
import { resultadoFinal, fmt } from '../lib/calculo.js'
import { dataBR } from '../lib/util.js'

export default function Painel() {
  const { email, isAdmin } = useAuth()
  const [defesas, setDefesas] = useState(null)
  const [minhas, setMinhas] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    (async () => {
      const { data: d, error } = await supabase.from('defesas').select('*, membros(*)').order('data_defesa', { ascending: false, nullsFirst: true })
      if (error) { setErro(error.message); return }
      setDefesas(d)
      const meus = []
      d.forEach((df) => df.membros.forEach((m) => { if (m.email.toLowerCase() === email.toLowerCase()) meus.push({ ...m, defesa: df }) }))
      setMinhas(meus)
    })()
  }, [email])

  if (erro) return <div className="container"><div className="erro">{erro}</div></div>
  if (!defesas) return <div className="container"><p className="muted">Carregando…</p></div>

  return (
    <div className="container">
      {minhas.length > 0 && (
        <section>
          <h2>Minhas avaliações</h2>
          <div className="grade">
            {minhas.map((m) => (
              <Link key={m.id} to={`/avaliar/${m.id}`} className="card item">
                <div className="linha-topo">
                  <span className="tag">{PAPEIS[m.papel].label}</span>
                  {m.confirmado_em ? <span className="status ok">Confirmada</span> : <span className="status pend">Pendente</span>}
                </div>
                <b>{m.defesa.aluno_nome}</b>
                <span className="muted pequeno">{m.defesa.titulo}</span>
                <span className="muted pequeno">{dataBR(m.defesa.data_defesa)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {isAdmin && (
        <section>
          <div className="linha-topo">
            <h2>Defesas cadastradas</h2>
            <Link to="/nova" className="btn">+ Nova defesa</Link>
          </div>
          {defesas.length === 0 && <p className="muted">Nenhuma defesa ainda. Clique em “Nova defesa” para cadastrar a primeira.</p>}
          <table className="tabela">
            <thead><tr><th>Data</th><th>Aluno(a)</th><th>Banca</th><th>Nota final</th><th></th></tr></thead>
            <tbody>
              {defesas.map((d) => {
                const r = resultadoFinal(d.membros, d.nota_minima)
                return (
                  <tr key={d.id}>
                    <td>{dataBR(d.data_defesa)}</td>
                    <td><b>{d.aluno_nome}</b><div className="muted pequeno">{d.titulo}</div></td>
                    <td>{r.confirmados}/{r.total} confirmaram</td>
                    <td>{r.todosConfirmados ? <b className={r.aprovado ? 'txt-ok' : 'txt-erro'}>{fmt(r.final)}</b> : <span className="muted">—</span>}
                      {d.encerrada_em && <div className="pequeno muted">encerrada</div>}</td>
                    <td><Link to={`/defesa/${d.id}`}>Abrir →</Link></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      )}

      {!isAdmin && minhas.length === 0 && <p className="muted">Você ainda não está cadastrado(a) em nenhuma banca.</p>}
    </div>
  )
}
