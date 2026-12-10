const UNI = ['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove']
const DEZ = ['', '', 'vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa']

function ate99(n) {
  if (n < 20) return UNI[n]
  const d = Math.floor(n / 10), u = n % 10
  return u ? `${DEZ[d]} e ${UNI[u]}` : DEZ[d]
}

// 4.5 → "quatro inteiros e cinquenta centésimos"; 10 → "dez inteiros"
export function notaExtenso(x) {
  const c = Math.round((Number(x) || 0) * 100)
  const i = Math.floor(c / 100), f = c % 100
  const pi = `${ate99(i)} ${i === 1 ? 'inteiro' : 'inteiros'}`
  if (!f) return pi
  return `${pi} e ${ate99(f)} ${f === 1 ? 'centésimo' : 'centésimos'}`
}
