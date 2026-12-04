import { ErroApi } from './servico'

// Hospedagens gratuitas podem levar quase um minuto para acordar.
const TEMPO_LIMITE_MS = 60_000

export function criarServicoHttp(base) {
  async function pedir(caminho, opcoes = {}) {
    const headers = {}
    if (opcoes.corpo !== undefined) headers['Content-Type'] = 'application/json'
    if (opcoes.token) headers.Authorization = `Bearer ${opcoes.token}`

    let resposta
    try {
      resposta = await fetch(base + caminho, {
        method: opcoes.metodo ?? 'GET',
        headers,
        body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
        signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      })
    } catch {
      throw new ErroApi('Não foi possível falar com o servidor. Confira sua conexão e tente de novo.')
    }

    if (resposta.status === 204) return undefined
    const dados = await resposta.json().catch(() => null)
    if (!resposta.ok) {
      // Rota que a API ainda não tem: o Express responde 404 em HTML, sem { error }.
      const padrao =
        resposta.status === 404 && !dados
          ? 'Esta função ainda não está disponível no servidor.'
          : `O servidor respondeu com erro ${resposta.status}.`
      throw new ErroApi(dados?.error ?? padrao, resposta.status)
    }
    if (dados === null && resposta.status !== 201)
      throw new ErroApi('O servidor enviou uma resposta que não deu para ler.', resposta.status)
    return dados
  }

  const filtro = (modulo) => (modulo ? `?modulo=${modulo}` : '')

  // Se a API ignorar ?modulo=, o filtro também é feito aqui.
  const doModulo = (lista, modulo) => (modulo ? lista.filter((item) => !item.modulo || item.modulo === modulo) : lista)

  // Aceita campos em snake_case e preenche o que a API ainda não envia, para as telas não quebrarem.
  const normalizarLinha = (linha) => ({
    ...linha,
    paradas: (linha.paradas ?? []).map((p, i) => ({ ...p, ordem: p.ordem ?? i + 1 })),
    horarios: (linha.horarios ?? []).map((h) => ({ ...h, paradaId: h.paradaId ?? h.parada_id })),
    trajeto: linha.trajeto ?? [],
  })
  const normalizarVeiculo = (v) => ({
    ...v,
    linhaId: v.linhaId ?? v.linha_id,
    atualizadoEm: v.atualizadoEm ?? v.atualizado_em,
    proximaParada: v.proximaParada ?? null,
    etaMin: v.etaMin ?? null,
  })

  let linhasEmCache
  async function veiculosDoModulo(modulo) {
    const veiculos = (await pedir(`/veiculos${filtro(modulo)}`)).map(normalizarVeiculo)
    if (!modulo) return veiculos
    linhasEmCache ??= await pedir('/linhas')
    const linhasDoModulo = new Set(linhasEmCache.filter((l) => l.modulo === modulo).map((l) => l.id))
    return veiculos.filter((v) => linhasDoModulo.has(v.linhaId))
  }

  const autenticar = (rota, email, password) => pedir(`/auth/${rota}`, { metodo: 'POST', corpo: { email, password } })

  return {
    modoDemonstracao: false,
    listarLinhas: async (modulo) => doModulo(await pedir(`/linhas${filtro(modulo)}`), modulo),
    obterLinha: async (id) => normalizarLinha(await pedir(`/linhas/${encodeURIComponent(id)}`)),
    listarParadas: async (modulo) => doModulo(await pedir(`/paradas${filtro(modulo)}`), modulo),
    listarVeiculos: veiculosDoModulo,
    async cadastrar(email, senha) {
      const { token, user } = await autenticar('cadastro', email, senha)
      return token ? { token, user } : null
    },
    async entrar(email, senha) {
      const { token, user } = await autenticar('login', email, senha)
      if (!token) throw new ErroApi('O servidor não devolveu o acesso. Tente de novo.')
      return { token, user }
    },
    listarFavoritos: (token) => pedir('/favoritos', { token }),
    adicionarFavorito: (token, alvo) => pedir('/favoritos', { metodo: 'POST', corpo: alvo, token }),
    removerFavorito: (token, id) => pedir(`/favoritos/${id}`, { metodo: 'DELETE', token }),
    listarCorridas: (token) => pedir('/corridas', { token }),
    chamarCarrinho: (token, origemId, destinoId) => pedir('/corridas', { metodo: 'POST', corpo: { origemId, destinoId }, token }),
    atualizarCorrida: (token, id, status, veiculoId) => pedir(`/corridas/${id}`, { metodo: 'PATCH', corpo: { status, veiculoId }, token }),
    listarVeiculosCadastrados: async (token) => (await pedir('/motorista/veiculos', { token })).map(normalizarVeiculo),
    listarChamados: (token) => pedir('/motorista/corridas', { token }),
    enviarPosicao: (token, veiculoId, lat, lng) =>
      pedir(`/veiculos/${encodeURIComponent(veiculoId)}/posicao`, { metodo: 'PUT', corpo: { lat, lng }, token }),
    pararPosicao: (token, veiculoId) => pedir(`/veiculos/${encodeURIComponent(veiculoId)}/posicao`, { metodo: 'DELETE', token }),
    enviarAvaliacao: (token, avaliacao) => pedir('/avaliacoes', { metodo: 'POST', corpo: avaliacao, token: token ?? undefined }),
  }
}
