import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../supabase.js'
import { useAuth } from '../App.jsx'
import { PAPEIS, fichaDoPapel } from '../lib/criterios.js'
import { resultadoMembro, notasCompletas, totalSecao, fmt } from '../lib/calculo.js'
import { dataExtenso, nomeCompleto } from '../lib/util.js'

export default function Avaliar() {
  const { membroId } = useParams()
  const { email, isAdmin } = useAuth()
  const [m, setM] = useState(null)
  const [d, setD] = useState(null)
  const [notas, setNotas] = useState({ mono: {}, oral: {} })
  const [msg, setMsg] = useState(null)
  const [ocupado, setOcupado] = useState(false)

  async function carregar() {
    const { data, error } = await supabase.from('membros').select('*, defesas(*)').eq('id', membroId).single()
    if (error) return setMsg({ t: 'erro', m: 'Ficha não encontrada ou sem permissão.' })
    const { defesas, ...mb } = data
    setM(mb); setD(defesas)
    setNotas({ mono: mb.notas?.mono || {}, oral: mb.notas?.oral || {} })
  }
  useEffect(() => { carregar() }, [membroId])

  if (!m) return <div className="container">{msg ? <div className="erro">{msg.m}</div> : <p className="muted">Carregando…</p>}</div>

  const ficha = fichaDoPapel(m.papel)
  const souEu = m.email.toLowerCase() === email.toLowerCase()
  const travado = Boolean(m.confirmado_em) || Boolean(d.encerrada_em) || (!souEu && !isAdmin)
  const r = resultadoMembro(m.papel, notas)
  const completo = notasCompletas(m.papel, notas)

  function setNota(secao, key, max, valor) {
    let v = valor === '' ? '' : Number(String(valor).replace(',', '.'))
    if (v !== '' && (isNaN(v) || v < 0)) v = 0
    if (v !== '' && v > max) v = max
    setNotas({ ...notas, [secao]: { ...notas[secao], [key]: v } })
  }

  async function gravar(confirmar) {
    if (confirmar) {
      if (!completo) return setMsg({ t: 'erro', m: 'Preencha todos os critérios antes de confirmar.' })
      if (!confirm(`Confirmar sua avaliação com média ${fmt(r.media)}? Depois de confirmada, só a coordenação pode reabrir.`)) return
    }
    setOcupado(true); setMsg(null)
    const { error } = await supabase.rpc('salvar_notas', { p_membro: m.id, p_notas: notas, p_media: r.media, p_confirmar: confirmar })
    setOcupado(false)
    if (error) return setMsg({ t: 'erro', m: error.message })
    setMsg({ t: 'ok', m: confirmar ? 'Avaliação confirmada. Obrigada!' : 'Rascunho salvo.' })
    carregar()
  }

  const secaoUI = (nome, secao) => (
    <div className="card">
      <h3>{secao.titulo}</h3>
      <table className="tabela ficha">
        <thead><tr><th>Critério</th><th className="num">Nota máx.</th><th className="num">Nota atribuída</th></tr></thead>
        <tbody>
          {secao.grupos.map((g, gi) => [
            g.nome && <tr key={'g' + gi} className="grupo"><td colSpan={3}>{g.nome}</td></tr>,
            ...g.itens.map((it) => (
              <tr key={it.key}>
                <td>{it.label}</td>
                <td className="num">{fmt(it.max)}</td>
                <td className="num">
                  <input type="number" inputMode="decimal" min="0" max={it.max} step="0.1" disabled={travado}
                    value={notas[nome][it.key] ?? ''} onChange={(e) => setNota(nome, it.key, it.max, e.target.value)} />
                </td>
              </tr>
            )),
          ])}
          <tr className="total"><td>TOTAL</td><td className="num">10,00</td><td className="num">{fmt(totalSecao(secao, notas[nome]))}</td></tr>
        </tbody>
      </table>
    </div>
  )

  return (
    <div className="container">
      <Link to={isAdmin ? `/defesa/${d.id}` : '/'} className="muted">← Voltar</Link>
      <h1>Ficha de avaliação</h1>
      <div className="card info">
        <div><span className="muted">Estudante</span><b>{d.aluno_nome}{d.matricula && ` (${d.matricula})`}</b></div>
        <div><span className="muted">Título</span><b>{d.titulo}</b></div>
        <div><span className="muted">Examinador(a)</span><b>{nomeCompleto(m)} — {PAPEIS[m.papel].label}{m.instituicao && ` (${m.instituicao})`}</b></div>
        <div><span className="muted">Data</span><b>{dataExtenso(d.data_defesa)}</b></div>
        <div className="pequeno muted">{ficha.titulo}</div>
      </div>

      {m.confirmado_em && <div className="ok">Avaliação confirmada em {new Date(m.confirmado_em).toLocaleString('pt-BR')}.</div>}
      {!souEu && isAdmin && !m.confirmado_em && <div className="aviso">Você está vendo a ficha de outra pessoa como coordenação. Se lançar notas aqui, elas ficam no nome de {m.nome}.</div>}

      {secaoUI('mono', ficha.mono)}
      {secaoUI('oral', ficha.oral)}

      <div className="card destaque">
        <h3>Resultado final</h3>
        <table className="tabela">
          <tbody>
            <tr><td>{ficha.rotuloMono} — peso 8</td><td className="num">{fmt(r.mono)} × 0,8 = <b>{fmt(r.monoPond)}</b></td></tr>
            <tr><td>Apresentação Oral — peso 2</td><td className="num">{fmt(r.oral)} × 0,2 = <b>{fmt(r.oralPond)}</b></td></tr>
            <tr className="total"><td>Média Final</td><td className="num"><b>{fmt(r.media)}</b></td></tr>
          </tbody>
        </table>
      </div>

      {msg && <div className={msg.t}>{msg.m}</div>}
      <div className="acoes">
        {!travado && <>
          <button className="btn sec" disabled={ocupado} onClick={() => gravar(false)}>Salvar rascunho</button>
          <button className="btn" disabled={ocupado || !completo} onClick={() => gravar(true)}>Confirmar avaliação</button>
        </>}
        <Link className="btn-link" to={`/doc/ficha/${m.id}`} target="_blank">Imprimir ficha</Link>
      </div>
    </div>
  )
}
