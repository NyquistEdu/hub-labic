const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']

export function dataBR(iso) {
  if (!iso) return 'Data a definir'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export function dataExtenso(iso) {
  if (!iso) return '___ de __________ de ____'
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} de ${MESES[m - 1]} de ${y}`
}

export function horaBR(t) {
  if (!t) return '__h__'
  const [h, mi] = t.split(':')
  return `${h}h${mi}`
}

export function nomeCompleto(m) {
  return [m.titulacao, m.nome].filter(Boolean).join(' ')
}

// Formato da Ata oficial: "09 de julho de 2026" (dia com dois dígitos)
export function dataAta(iso, mesMaiusculo = false) {
  if (!iso) return '___ de __________ de ____'
  const [y, m, d] = iso.split('-').map(Number)
  let mes = MESES[m - 1]
  if (mesMaiusculo) mes = mes[0].toUpperCase() + mes.slice(1)
  return `${String(d).padStart(2, '0')} de ${mes} de ${y}`
}

export function horaAta(t) {
  return t ? t.slice(0, 5) : '__:__'
}

// "Campus Lagarto" → "Lagarto"
export function cidadeDoCampus(campus) {
  return (campus || 'Aracaju').replace(/^campus\s+/i, '').trim() || 'Aracaju'
}

// 9.8 → "9,8"; 10 → "10"; 7.34 → "7,34"
export function notaCurta(n) {
  return (Number(n) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}
