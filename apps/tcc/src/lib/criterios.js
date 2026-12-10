// Critérios conforme IN 06/2024 – IFS (mesmos da planilha usada hoje)

// Apêndice 3 – Ficha Individual de Avaliação da Apresentação do TCC
// (avaliadores interno/externo e coorientador)
export const FICHA_APRESENTACAO = {
  id: 'apresentacao',
  titulo: 'Apêndice 3 – Ficha Individual de Avaliação da Apresentação do TCC (IN 06/2024)',
  mono: {
    titulo: 'Monografia (Trabalho Escrito)',
    grupos: [
      { nome: 'Introdução', itens: [
        { key: 'rev_lit', label: 'Revisão da Literatura', max: 1 },
        { key: 'coer_intro', label: 'Coerência entre a Introdução, Objetivos e Métodos', max: 1.5 },
      ]},
      { nome: 'Desenvolvimento', itens: [
        { key: 'normas_tec', label: 'Atendimento às normas técnicas para apresentação de trabalhos científicos', max: 1 },
        { key: 'norma_culta', label: 'Atendimento à norma culta da escrita', max: 1 },
        { key: 'raciocinio', label: 'Raciocínio lógico', max: 1.5 },
        { key: 'tema_area', label: 'Relação entre o tema e a área de concentração do curso', max: 1 },
        { key: 'resultados', label: 'Análise dos Resultados e Conclusão', max: 1.5 },
      ]},
      { nome: 'Conclusão', itens: [
        { key: 'coer_concl', label: 'Coerência entre Objetivos e Métodos e a Conclusão', max: 1.5 },
      ]},
    ],
  },
  oral: {
    titulo: 'Apresentação Oral',
    grupos: [{ nome: null, itens: [
      { key: 'tempo', label: 'Gestão do tempo (máximo de 25 min)', max: 1 },
      { key: 'pertinencia', label: 'Pertinência em relação ao trabalho escrito', max: 2 },
      { key: 'dominio', label: 'Domínio do assunto', max: 3 },
      { key: 'sequencia', label: 'Sequência lógica e continuidade do assunto', max: 2 },
      { key: 'vocabulario', label: 'Vocabulário adequado', max: 1 },
      { key: 'recursos', label: 'Utilização adequada dos recursos escolhidos', max: 1 },
    ]}],
  },
  pesoMono: 0.8, pesoOral: 0.2,
  rotuloMono: 'Monografia (Trabalho Escrito)',
}

// Apêndice 2 – Ficha Individual de Avaliação da Orientação do TCC (orientador)
export const FICHA_ORIENTACAO = {
  id: 'orientacao',
  titulo: 'Apêndice 2 – Ficha Individual de Avaliação da Orientação do TCC (IN 06/2024)',
  mono: {
    titulo: 'Monografia (Desempenho durante a elaboração do TCC)',
    grupos: [{ nome: null, itens: [
      { key: 'assiduidade', label: 'Assiduidade nas reuniões agendadas', max: 1 },
      { key: 'pontualidade', label: 'Pontualidade nas reuniões agendadas', max: 1 },
      { key: 'atividades', label: 'Cumprimento das atividades', max: 2 },
      { key: 'prazos', label: 'Cumprimento dos prazos pré-estabelecidos', max: 2 },
      { key: 'redacao', label: 'Comprometimento com a qualidade da redação do TCC (coerência, coesão, linguagem formal)', max: 2 },
      { key: 'proatividade', label: 'Proatividade e autonomia intelectual na solução dos problemas', max: 2 },
    ]}],
  },
  oral: {
    titulo: 'Apresentação Oral',
    grupos: [{ nome: null, itens: [
      { key: 'tempo', label: 'Gestão do tempo', max: 1 },
      { key: 'pertinencia', label: 'Pertinência em relação ao trabalho escrito', max: 2 },
      { key: 'dominio', label: 'Domínio do assunto', max: 3 },
      { key: 'sequencia', label: 'Sequência lógica e objetividade', max: 2 },
      { key: 'vocabulario', label: 'Vocabulário adequado', max: 1 },
      { key: 'recursos', label: 'Utilização adequada dos recursos escolhidos', max: 1 },
    ]}],
  },
  pesoMono: 0.8, pesoOral: 0.2,
  rotuloMono: 'Monografia (Desempenho durante a elaboração do TCC)',
}

export const PAPEIS = {
  orientador: { label: 'Orientador(a)', ordem: 1 },
  coorientador: { label: 'Coorientador(a)', ordem: 2 },
  avaliador_interno: { label: 'Avaliador(a) Interno(a)', ordem: 3 },
  avaliador_externo: { label: 'Avaliador(a) Externo(a)', ordem: 4 },
}

export function fichaDoPapel(papel) {
  return papel === 'orientador' ? FICHA_ORIENTACAO : FICHA_APRESENTACAO
}

export function itensDe(secao) {
  return secao.grupos.flatMap((g) => g.itens)
}
