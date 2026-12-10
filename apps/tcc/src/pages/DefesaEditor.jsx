import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { supabase } from '../supabase.js'
import { useAuth } from '../App.jsx'
import { PAPEIS } from '../lib/criterios.js'
import { resultadoMembro, resultadoFinal, fmt } from '../lib/calculo.js'
import { nomeCompleto, dataExtenso, horaBR } from '../lib/util.js'

const DEFESA_VAZIA = { aluno_nome: '', matricula: '', curso: 'Bacharelado em Engenharia Elétrica', campus: 'Campus Aracaju',
  titulo: '', data_defesa: '', horario: '', local: '', nota_minima: 6, observacoes: '' }
const membroVazio = (papel) => ({ _novo: true, _k: Math.random().toString(36).slice(2), papel, nome: '', titulacao: '', instituicao: '', email: '', notas: {} })

export default function DefesaEditor({ nova }) {
  const { id } = useParams()
  const nav = useNavigate()
  const { isAdmin } = useAuth()
  const [d, setD] = useState(nova ? DEFESA_VAZIA : null)
  const [membros, setMembros] = useState(nova ? [membroVazio('orientador'), membroVazio('avaliador_interno'), membroVazio('avaliador_externo')] : [])
  const [removidos, setRemovidos] = useState([])
  const [msg, setMsg] = useState(null)
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    const { data, error } = await supabase.from('defesas').select('*, membros(*)').eq('id', id).single()
    if (error) { setMsg({ t: 'erro', m: error.message }); return }
    const { membros: ms, ...df } = data
    setD({ ...df, data_defesa: df.data_defesa || '', horario: df.horario?.slice(0, 5) || '' })
    setMembros(ms.sort((a, b) => PAPEIS[a.papel].ordem - PAPEIS[b.papel].ordem || a.ordem - b.ordem))
    setRemovidos([])
  }
  useEffect(() => { if (!nova) carregar() }, [id])

  if (!isAdmin) return <div className="container"><div className="erro">Apenas a coordenação pode editar defesas.</div></div>
  if (!d) return <div className="container"><p className="muted">{msg?.m || 'Carregando…'}</p></div>

  const encerrada = Boolean(d.encerrada_em)
  const setCampo = (k) => (e) => setD({ ...d, [k]: e.target.value })
  const setM = (i, k, v) => setMembros(membros.map((m, j) => (j === i ? { ...m, [k]: v } : m)))
  const temCo = membros.some((m) => m.papel === 'coorientador')

  async function salvar() {
    setMsg(null)
    if (!d.aluno_nome.trim() || !d.titulo.trim()) return setMsg({ t: 'erro', m: 'Preencha nome do aluno e título.' })
    for (const m of membros) if (!m.nome.trim() || !m.email.trim()) return setMsg({ t: 'erro', m: `Preencha nome e e-mail de ${PAPEIS[m.papel].label}.` })
    if (!membros.some((m) => m.papel === 'orientador')) return setMsg({ t: 'erro', m: 'A banca precisa de um(a) orientador(a).' })
    setSalvando(true)
    const { id: _i, created_at, encerrada_em, ...campos } = d
    const payload = { ...campos, data_defesa: d.data_defesa || null, horario: d.horario || null, nota_minima: Number(d.nota_minima) || 6 }
    let defesaId = id
    if (nova) {
      const { data, error } = await supabase.from('defesas').insert(payload).select().single()
      if (error) { setSalvando(false); return setMsg({ t: 'erro', m: error.message }) }
      defesaId = data.id
    } else {
      const { error } = await supabase.from('defesas').update(payload).eq('id', id)
      if (error) { setSalvando(false); return setMsg({ t: 'erro', m: error.message }) }
    }
    if (removidos.length) await supabase.from('membros').delete().in('id', removidos)
    for (const [i, m] of membros.entries()) {
      const linha = { defesa_id: defesaId, papel: m.papel, ordem: i, nome: m.nome.trim(), titulacao: m.titulacao?.trim() || null,
        instituicao: m.instituicao?.trim() || null, email: m.email.trim().toLowerCase() }
      const { error } = m._novo
        ? await supabase.from('membros').insert(linha)
        : await supabase.from('membros').update(linha).eq('id', m.id)
      if (error) { setSalvando(false); return setMsg({ t: 'erro', m: error.message }) }
    }
    setSalvando(false)
    if (nova) nav(`/defesa/${defesaId}`)
    else { await carregar(); setMsg({ t: 'ok', m: 'Salvo.' }) }
  }

  async function reabrir(m) {
    if (!confirm(`Reabrir as notas de ${m.nome}? A pessoa poderá editar e confirmar de novo.`)) return
    const { error } = await supabase.from('membros').update({ confirmado_em: null, media: null }).eq('id', m.id)
    if (error) return setMsg({ t: 'erro', m: error.message })
    carregar()
  }

  async function encerrar(valor) {
    const { error } = await supabase.from('defesas').update({ encerrada_em: valor }).eq('id', id)
    if (error) return setMsg({ t: 'erro', m: error.message })
    carregar()
  }

  async function excluir() {
    if (!confirm('Excluir esta defesa e todas as notas? Não dá para desfazer.')) return
    const { error } = await supabase.from('defesas').delete().eq('id', id)
    if (error) return setMsg({ t: 'erro', m: error.message })
    nav('/')
  }

  function convite(m) {
    const txt = `Olá, ${nomeCompleto(m)}!\n\nVocê está cadastrado(a) como ${PAPEIS[m.papel].label} na banca de TCC de ${d.aluno_nome}, ` +
      `“${d.titulo}”, em ${dataExtenso(d.data_defesa)}${d.horario ? `, às ${horaBR(d.horario)}` : ''}.\n\n` +
      `Para lançar suas notas, acesse ${window.location.origin}/tcc e entre com este e-mail (${m.email}). ` +
      `Você receberá um link de acesso, sem senha.\n\nObrigada!`
    navigator.clipboard.writeText(txt)
    setMsg({ t: 'ok', m: `Convite para ${m.nome} copiado. É só colar no e-mail ou WhatsApp.` })
  }

  const res = !nova && resultadoFinal(membros.filter((m) => !m._novo), d.nota_minima)

  return (
    <div className="container">
      <Link to="/" className="muted">← Voltar</Link>
      <h1>{nova ? 'Nova defesa' : d.aluno_nome}</h1>
      {encerrada && <div className="aviso">Defesa encerrada — notas travadas. <button className="btn-link" onClick={() => encerrar(null)}>Reabrir defesa</button></div>}

      <div className="card">
        <h3>Dados do TCC</h3>
        <div className="form-grade">
          <label className="col2">Nome do(a) estudante<input value={d.aluno_nome} onChange={setCampo('aluno_nome')} /></label>
          <label>Matrícula<input value={d.matricula || ''} onChange={setCampo('matricula')} /></label>
          <label className="col3">Título do TCC<textarea rows={2} value={d.titulo} onChange={setCampo('titulo')} /></label>
          <label className="col2">Curso<input value={d.curso || ''} onChange={setCampo('curso')} /></label>
          <label>Campus<input value={d.campus || ''} onChange={setCampo('campus')} /></label>
          <label>Data da defesa<input type="date" value={d.data_defesa} onChange={setCampo('data_defesa')} /></label>
          <label>Horário<input type="time" value={d.horario} onChange={setCampo('horario')} /></label>
          <label>Nota mínima p/ aprovação<input type="number" step="0.1" min="0" max="10" value={d.nota_minima} onChange={setCampo('nota_minima')} /></label>
          <label className="col3">Local (sala ou link)<input value={d.local || ''} onChange={setCampo('local')} /></label>
        </div>
      </div>

      <div className="card">
        <div className="linha-topo">
          <h3>Banca examinadora</h3>
          <div className="acoes">
            {!temCo && <button className="btn sec" onClick={() => setMembros([...membros, membroVazio('coorientador')])}>+ Coorientador(a)</button>}
            <button className="btn sec" onClick={() => setMembros([...membros, membroVazio('avaliador_interno')])}>+ Avaliador(a)</button>
          </div>
        </div>
        {membros.map((m, i) => {
          const r = resultadoMembro(m.papel, m.notas)
          return (
            <div key={m.id || m._k} className="membro">
              <div className="form-grade">
                <label>Papel
                  <select value={m.papel} onChange={(e) => setM(i, 'papel', e.target.value)} disabled={!m._novo && Object.keys(m.notas || {}).length > 0}>
                    {Object.entries(PAPEIS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </label>
                <label>Titulação<input placeholder="Dr., Dra., Me., Ma." value={m.titulacao || ''} onChange={(e) => setM(i, 'titulacao', e.target.value)} /></label>
                <label>Nome<input value={m.nome} onChange={(e) => setM(i, 'nome', e.target.value)} /></label>
                <label>Instituição<input placeholder="IFS/Aracaju" value={m.instituicao || ''} onChange={(e) => setM(i, 'instituicao', e.target.value)} /></label>
                <label className="col2">E-mail de login<input type="email" value={m.email} onChange={(e) => setM(i, 'email', e.target.value)} /></label>
              </div>
              <div className="membro-rodape">
                {m._novo ? <span className="muted pequeno">Novo — salve para liberar o acesso.</span> : (
                  <>
                    {m.confirmado_em
                      ? <span className="status ok">Confirmou · média {fmt(r.media)}</span>
                      : <span className="status pend">{Object.keys(m.notas || {}).length ? 'Rascunho salvo' : 'Aguardando notas'}</span>}
                    <button className="btn-link" onClick={() => convite(m)}>Copiar convite</button>
                    <Link to={`/avaliar/${m.id}`}>Ver ficha</Link>
                    {m.confirmado_em && !encerrada && <button className="btn-link" onClick={() => reabrir(m)}>Reabrir notas</button>}
                    <Link to={`/doc/declaracao/${m.id}`} target="_blank">Declaração</Link>
                  </>
                )}
                {!encerrada && <button className="btn-link perigo" onClick={() => { if (!m._novo) setRemovidos([...removidos, m.id]); setMembros(membros.filter((_, j) => j !== i)) }}>Remover</button>}
              </div>
            </div>
          )
        })}
      </div>

      {msg && <div className={msg.t}>{msg.m}</div>}
      <div className="acoes">
        <button className="btn" onClick={salvar} disabled={salvando || encerrada}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        {!nova && <button className="btn-link perigo" onClick={excluir}>Excluir defesa</button>}
      </div>

      {!nova && (
        <div className="card destaque">
          <h3>Resultado</h3>
          <table className="tabela">
            <thead><tr><th>Examinador(a)</th><th>Monografia ×0,8</th><th>Oral ×0,2</th><th>Média</th></tr></thead>
            <tbody>
              {membros.filter((m) => !m._novo).map((m) => {
                const r = resultadoMembro(m.papel, m.notas)
                return <tr key={m.id}><td>{PAPEIS[m.papel].label} — {m.nome}{!m.confirmado_em && <span className="muted"> (não confirmada)</span>}</td>
                  <td>{fmt(r.monoPond)}</td><td>{fmt(r.oralPond)}</td><td><b>{fmt(r.media)}</b></td></tr>
              })}
            </tbody>
          </table>
          <div className="final">
            Nota final: <b>{fmt(res.final)}</b>
            {res.todosConfirmados
              ? <span className={res.aprovado ? 'status ok' : 'status erro'}>{res.aprovado ? 'APROVADO(A)' : 'REPROVADO(A)'}</span>
              : <span className="status pend">{res.confirmados}/{res.total} confirmaram — resultado parcial</span>}
          </div>
          <div className="acoes">
            {!encerrada && <button className="btn" disabled={!res.todosConfirmados} onClick={() => encerrar(new Date().toISOString())}>Encerrar defesa e travar notas</button>}
            <Link className="btn sec" to={`/doc/ata/${id}`} target="_blank">Ata de defesa</Link>
            <Link className="btn sec" to={`/doc/folha/${id}`} target="_blank">Folha de aprovação</Link>
            <Link className="btn sec" to={`/doc/declaracoes/${id}`} target="_blank">Todas as declarações</Link>
          </div>
          {!res.todosConfirmados && <p className="muted pequeno">Os documentos ficam com marca de “prévia” até todos confirmarem.</p>}
        </div>
      )}
    </div>
  )
}
