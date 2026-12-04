import { afterEach, describe, expect, it, vi } from 'vitest'
import { criarServicoHttp } from './http'

function respostas(mapa) {
  vi.stubGlobal('fetch', async (url) => {
    const caminho = new URL(url).pathname
    if (!(caminho in mapa)) return new Response('<pre>Cannot GET</pre>', { status: 404 })
    return new Response(JSON.stringify(mapa[caminho]), { status: 200 })
  })
}

afterEach(() => vi.unstubAllGlobals())

describe('cliente da API', () => {
  const api = criarServicoHttp('http://api.teste')

  it('linha sem horários não quebra a tela', async () => {
    respostas({ '/linhas/c01': { id: 'c01', paradas: [{ id: 'a' }, { id: 'b' }] } })
    const linha = await api.obterLinha('c01')
    expect(linha.horarios).toEqual([])
    expect(linha.paradas.map((p) => p.ordem)).toEqual([1, 2])
  })

  it('filtra por módulo mesmo se a API ignorar o filtro', async () => {
    respostas({
      '/linhas': [
        { id: 'd01', modulo: 'externo' },
        { id: 'c01', modulo: 'interno' },
      ],
      '/veiculos': [
        { id: 'v1', linha_id: 'c01' },
        { id: 'v2', linhaId: 'd01' },
      ],
    })
    expect((await api.listarLinhas('interno')).map((l) => l.id)).toEqual(['c01'])
    expect((await api.listarVeiculos('interno')).map((v) => v.id)).toEqual(['v1'])
  })

  it('rota que a API ainda não tem vira mensagem clara', async () => {
    respostas({})
    await expect(api.listarFavoritos('tok')).rejects.toThrow('ainda não está disponível')
  })
})
