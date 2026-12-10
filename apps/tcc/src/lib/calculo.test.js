// Reproduz a planilha de exemplo (João Pedro): esperado 0, 0, 8, 10 → final 4,5
import assert from 'node:assert'
import { resultadoMembro, resultadoFinal } from './calculo.js'

const coorient = { mono: { rev_lit: 1, coer_intro: 1.5, normas_tec: 1, norma_culta: 1, raciocinio: 1.5, tema_area: 1, resultados: 1.5, coer_concl: 1.5 }, oral: {} }
const orient = {
  mono: { assiduidade: 1, pontualidade: 1, atividades: 2, prazos: 2, redacao: 2, proatividade: 2 },
  oral: { tempo: 1, pertinencia: 2, dominio: 3, sequencia: 2, vocabulario: 1, recursos: 1 },
}
assert.equal(resultadoMembro('coorientador', coorient).media, 8)
assert.equal(resultadoMembro('orientador', orient).media, 10)
const membros = [
  { papel: 'avaliador_interno', notas: {}, confirmado_em: 'x' },
  { papel: 'avaliador_externo', notas: {}, confirmado_em: 'x' },
  { papel: 'coorientador', notas: coorient, confirmado_em: 'x' },
  { papel: 'orientador', notas: orient, confirmado_em: 'x' },
]
const r = resultadoFinal(membros, 6)
assert.equal(r.final, 4.5)
assert.equal(r.aprovado, false)
console.log('OK – cálculo confere com a planilha (nota final 4,5)')
