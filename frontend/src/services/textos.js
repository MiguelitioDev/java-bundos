import { servico } from '.'

const demo = servico.modoDemonstracao

/** Frases que mudam quando o site passa a usar a API de verdade. */
export const textos = {
  avisoInicio: demo
    ? 'Projeto acadêmico. Linhas, paradas e horários são exemplos para a apresentação.'
    : 'Projeto estudantil em fase de teste, sem vínculo oficial com a Unifor. As informações podem falhar.',
  origemPosicoes: demo ? 'Posições de exemplo.' : 'Posições enviadas pelo celular de quem dirige.',
  rodape: demo
    ? 'Projeto acadêmico, sem vínculo oficial com a Unifor. Os dados exibidos são exemplos.'
    : 'Projeto estudantil em fase de teste, sem vínculo oficial com a Unifor.',
  horarios: demo ? 'Horários de exemplo.' : 'Horários previstos, sujeitos a atraso.',
}
