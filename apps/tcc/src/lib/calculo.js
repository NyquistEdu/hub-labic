import { fichaDoPapel, itensDe } from './criterios.js'

const r2 = (x) => Math.round(x * 100) / 100

export function totalSecao(secao, notas = {}) {
  return r2(itensDe(secao).reduce((s, it) => s + (Number(notas[it.key]) || 0), 0))
}

// Média do membro = Monografia(0–10) × 0,8 + Oral(0–10) × 0,2
export function resultadoMembro(papel, notas = {}) {
  const f = fichaDoPapel(papel)
  const mono = totalSecao(f.mono, notas.mono)
  const oral = totalSecao(f.oral, notas.oral)
  const monoPond = r2(mono * f.pesoMono)
  const oralPond = r2(oral * f.pesoOral)
  return { mono, oral, monoPond, oralPond, media: r2(monoPond + oralPond) }
}

// Uma nota está completa se todos os critérios foram preenchidos
export function notasCompletas(papel, notas = {}) {
  const f = fichaDoPapel(papel)
  const ok = (secao, n = {}) => itensDe(secao).every((it) => n[it.key] !== undefined && n[it.key] !== '' && n[it.key] !== null)
  return ok(f.mono, notas.mono) && ok(f.oral, notas.oral)
}

// Nota final = média simples das médias de todos os membros da banca
export function resultadoFinal(membros, notaMinima = 6) {
  const confirmados = membros.filter((m) => m.confirmado_em)
  const todos = membros.length > 0 && confirmados.length === membros.length
  const medias = membros.map((m) => resultadoMembro(m.papel, m.notas).media)
  const final = medias.length ? r2(medias.reduce((a, b) => a + b, 0) / medias.length) : 0
  return { final, todosConfirmados: todos, confirmados: confirmados.length, total: membros.length,
           aprovado: final >= Number(notaMinima) }
}

export const fmt = (n) => (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
