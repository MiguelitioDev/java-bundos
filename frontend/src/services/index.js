import { criarServicoDemonstracao } from './demonstracao'
import { criarServicoHttp } from './http'

const urlApi = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/$/, '')

export const servico = urlApi ? criarServicoHttp(urlApi) : criarServicoDemonstracao(window.localStorage)

export { ErroApi } from './servico'
