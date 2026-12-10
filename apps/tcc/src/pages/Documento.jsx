// Documentos para imprimir / salvar em PDF.
// Ata: Apêndice 5 (modelo oficial IFS). Folha e Declaração: provisórias.
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabase.js'
import { PAPEIS, fichaDoPapel } from '../lib/criterios.js'
import { resultadoMembro, resultadoFinal, totalSecao, fmt } from '../lib/calculo.js'
import { dataExtenso, nomeCompleto, dataAta, horaAta, cidadeDoCampus, notaCurta } from '../lib/util.js'

const ordenar = (ms) => [...ms].sort((a, b) => PAPEIS[a.papel].ordem - PAPEIS[b.papel].ordem || a.ordem - b.ordem)

export default function Documento() {
  const { tipo, id } = useParams()
  const [d, setD] = useState(null)
  const [membros, setMembros] = useState([])
  const [alvo, setAlvo] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    (async () => {
      let defesaId = id
      if (tipo === 'declaracao' || tipo === 'ficha') {
        const { data, error } = await supabase.from('membros').select('defesa_id').eq('id', id).single()
        if (error) return setErro('Documento não encontrado.')
        defesaId = data.defesa_id
      }
      const { data, error } = await supabase.from('defesas').select('*, membros(*)').eq('id', defesaId).single()
      if (error) return setErro('Documento não encontrado.')
      const ms = ordenar(data.membros)
      setD(data); setMembros(ms)
      setAlvo(ms.find((m) => m.id === id) || null)
    })()
  }, [tipo, id])

  if (erro) return <div className="container"><div className="erro">{erro}</div></div>
  if (!d) return <div className="container"><p className="muted">Carregando…</p></div>

  const res = resultadoFinal(membros, d.nota_minima)
  const previa = !res.todosConfirmados && tipo !== 'ficha' && tipo !== 'declaracao' && tipo !== 'declaracoes'

  let paginas
  if (tipo === 'ata') paginas = [<Ata key="a" d={d} membros={membros} res={res} />]
  else if (tipo === 'folha') paginas = [<Folha key="f" d={d} membros={membros} res={res} />]
  else if (tipo === 'declaracoes') paginas = membros.map((m) => <Declaracao key={m.id} d={d} m={m} />)
  else if (tipo === 'declaracao' && alvo) paginas = [<Declaracao key="d" d={d} m={alvo} />]
  else if (tipo === 'ficha' && alvo) paginas = [<Ficha key="fi" d={d} m={alvo} />]
  else return <div className="container"><div className="erro">Tipo de documento inválido.</div></div>

  return (
    <div className="doc-wrap">
      <div className="no-print doc-barra">
        <button className="btn" onClick={() => window.print()}>Imprimir / Salvar PDF</button>
        {previa && <span className="status pend">Prévia — nem todos os membros confirmaram as notas</span>}
      </div>
      {paginas.map((p, i) => <div key={i} className={'pagina' + (previa ? ' previa' : '')}>{p}</div>)}
    </div>
  )
}

function Cabecalho() {
  return <img className="doc-cab-img" src={import.meta.env.BASE_URL + "cabecalho-ifs.jpg"} alt="Ministério da Educação – Instituto Federal de Sergipe" />
}

function Assinatura({ m, legenda }) {
  return (
    <div className="assin">
      <div className="assin-linha" />
      <div><b>{nomeCompleto(m)}</b></div>
      <div className="pequeno">{legenda || PAPEIS[m.papel].label}{m.instituicao ? ` — ${m.instituicao}` : ''}</div>
    </div>
  )
}

// Rótulos da Ata: Orientador, Coorientador, Examinador I, II, III…
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI']
function rotulosAta(membros) {
  let k = 0
  return membros.map((m) => {
    if (m.papel === 'orientador') return { m, rot: 'Orientador', assin: 'Prof(a). Orientador(a):' }
    if (m.papel === 'coorientador') return { m, rot: 'Coorientador', assin: 'Coorientador(a):' }
    const r = ROMANOS[k++] || String(k)
    return { m, rot: `Examinador ${r}`, assin: `Examinador(a) ${r}:` }
  })
}

function Ata({ d, membros, res }) {
  const comCo = membros.some((m) => m.papel === 'coorientador')
  const itens = rotulosAta(membros)
  const lista = itens.map(({ m, rot }, i) =>
    `${i === 0 ? '' : i === itens.length - 1 ? ' e ' : ', '}${nomeCompleto(m)} (${rot})`).join('')
  return (
    <>
      <Cabecalho />
      <h2 className="doc-titulo ata-titulo">
        APÊNDICE 5 – ATA DA AVALIAÇÃO FINAL DO TRABALHO DE CONCLUSÃO DE CURSO<br />
        ({comCo ? 'com' : 'sem'} coorientador)
      </h2>
      <h3 className="centro ata-curso">Curso de {d.curso}</h3>
      <p className="justo">
        No dia {dataAta(d.data_defesa)}, às {horaAta(d.horario)}, pelo curso de {d.curso} do Instituto Federal
        de Sergipe – {d.campus}, instalou-se a banca examinadora da apresentação do Trabalho de Conclusão de
        Curso (TCC) do(a) estudante: <b>{d.aluno_nome}</b>, composta pelos(as) docentes: <b>{lista}</b>, a fim
        de proceder à arguição pública e avaliação do TCC do(a) estudante, intitulado: <b>{d.titulo.trim().toUpperCase()}</b>.
        Aberta a sessão, o(a) presidente da banca examinadora autorizou o início da apresentação. Após a
        apresentação do trabalho, foi realizada arguição e na sequência a banca examinadora se reuniu para a
        atribuição do conceito final.
      </p>
      <p className="justo">
        De acordo com normativa interna para trabalho de conclusão de curso, o(a) discente <b>{d.aluno_nome}</b> foi
        considerado(a) <b>{res.aprovado ? 'APROVADO' : 'REPROVADO'}</b> com conceito final <b>{notaCurta(res.final)}</b>.
      </p>
      <p><b>Assinam:</b></p>
      <div className="ata-assin">
        {itens.map(({ m, assin }) => (
          <div key={m.id} className="ata-assin-linha"><span>{assin}</span><span className="traco" /></div>
        ))}
      </div>
      <p className="centro ata-data">{cidadeDoCampus(d.campus)}, {dataAta(d.data_defesa, true)}</p>
    </>
  )
}

function Folha({ d, membros, res }) {
  return (
    <>
      <div className="centro"><b>{d.aluno_nome.toUpperCase()}</b></div>
      <div className="espaco" />
      <div className="centro"><b>{d.titulo.trim().toUpperCase()}</b></div>
      <div className="espaco" />
      <p className="recuo justo">
        Trabalho de Conclusão de Curso apresentado ao curso de {d.curso} do Instituto Federal de Educação,
        Ciência e Tecnologia de Sergipe – {d.campus}, como requisito parcial para a obtenção do título de
        {' '}{/bacharel/i.test(d.curso) ? 'Bacharel' : 'graduado(a)'} em {(d.curso || '').replace(/^Bacharelado em /i, '')}.
      </p>
      <p className="centro">{res.aprovado ? 'Aprovado' : <span className="txt-erro">Não aprovado</span>} em {dataExtenso(d.data_defesa)}.</p>
      <h3 className="centro">BANCA EXAMINADORA</h3>
      <div className="assin-coluna">{membros.map((m) => <Assinatura key={m.id} m={m} />)}</div>
    </>
  )
}

function Declaracao({ d, m }) {
  return (
    <>
      <Cabecalho />
      <div className="pequeno centro">{(d.campus || '').toUpperCase()} — {(d.curso || '').toUpperCase()}</div>
      <h2 className="doc-titulo">DECLARAÇÃO</h2>
      <p className="justo grande">
        Declaramos, para os devidos fins, que <b>{nomeCompleto(m)}</b>{m.instituicao ? `, vinculado(a) ao(à) ${m.instituicao},` : ''} participou
        como <b>{PAPEIS[m.papel].label}</b> da Banca Examinadora do Trabalho de Conclusão de Curso
        intitulado <b>“{d.titulo.trim()}”</b>, de autoria do(a) estudante {d.aluno_nome}, do curso
        de {d.curso} do Instituto Federal de Educação, Ciência e Tecnologia de Sergipe – {d.campus},
        realizada em {dataExtenso(d.data_defesa)}.
      </p>
      <p className="direita">{cidadeDoCampus(d.campus)}, {dataExtenso(d.data_defesa)}.</p>
      <div className="assin"><div className="assin-linha" /><div><b>Coordenação de TCC</b></div><div className="pequeno">{d.curso} — IFS</div></div>
    </>
  )
}

function Ficha({ d, m }) {
  const f = fichaDoPapel(m.papel)
  const r = resultadoMembro(m.papel, m.notas)
  const Secao = ({ nome, secao }) => (
    <table className="doc-tabela">
      <thead><tr><th>{secao.titulo}</th><th>Nota máx.</th><th>Nota atribuída</th></tr></thead>
      <tbody>
        {secao.grupos.flatMap((g, gi) => [
          g.nome && <tr key={'g' + gi} className="grupo"><td colSpan={3}>{g.nome}</td></tr>,
          ...g.itens.map((it) => <tr key={it.key}><td>{it.label}</td><td>{fmt(it.max)}</td><td>{m.notas?.[nome]?.[it.key] !== undefined && m.notas[nome][it.key] !== '' ? fmt(m.notas[nome][it.key]) : ''}</td></tr>),
        ])}
        <tr className="total"><td>TOTAL</td><td>10,00</td><td>{fmt(totalSecao(secao, m.notas?.[nome]))}</td></tr>
      </tbody>
    </table>
  )
  return (
    <>
      <Cabecalho />
      <h2 className="doc-titulo pequeno-t">{f.titulo}</h2>
      <p className="pequeno">
        <b>Estudante:</b> {d.aluno_nome}{d.matricula ? ` (${d.matricula})` : ''}<br />
        <b>Título:</b> {d.titulo}<br />
        <b>{PAPEIS[m.papel].label}:</b> {nomeCompleto(m)}{m.instituicao ? ` (${m.instituicao})` : ''}
      </p>
      <Secao nome="mono" secao={f.mono} />
      <Secao nome="oral" secao={f.oral} />
      <table className="doc-tabela">
        <tbody>
          <tr><td>{f.rotuloMono} (peso 8)</td><td>{fmt(r.monoPond)}</td></tr>
          <tr><td>Apresentação Oral (peso 2)</td><td>{fmt(r.oralPond)}</td></tr>
          <tr className="total"><td>Média Final</td><td><b>{fmt(r.media)}</b></td></tr>
        </tbody>
      </table>
      <p className="direita pequeno">{cidadeDoCampus(d.campus)}, {dataExtenso(d.data_defesa)}.</p>
      <Assinatura m={m} />
    </>
  )
}
