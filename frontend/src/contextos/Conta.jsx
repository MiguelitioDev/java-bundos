import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { ErroApi, servico } from '../services'

const CHAVE = servico.modoDemonstracao ? 'unirota.demo.sessao' : 'unirota.sessao'

// Na demonstração a sessão fica por aba (sessionStorage): dá para ser aluno numa janela
// e motorista em outra no mesmo navegador. Chamados e posições continuam compartilhados.
const armazenamento = () => (servico.modoDemonstracao ? window.sessionStorage : window.localStorage)

const Contexto = createContext(null)

function sessaoSalva() {
  try {
    const texto = armazenamento().getItem(CHAVE)
    return texto ? JSON.parse(texto) : null
  } catch {
    return null
  }
}

function salvar(sessao) {
  try {
    if (sessao) armazenamento().setItem(CHAVE, JSON.stringify(sessao))
    else armazenamento().removeItem(CHAVE)
  } catch {
    // Sem armazenamento, a sessão vale só até fechar a página.
  }
}

export function ProvedorConta({ children }) {
  const [sessao, setSessao] = useState(sessaoSalva)
  const [favoritos, setFavoritos] = useState()
  const [erro, setErro] = useState(null)
  const [tentativa, setTentativa] = useState(0)

  const guardar = useCallback((nova) => {
    salvar(nova)
    setFavoritos(undefined)
    setSessao(nova)
  }, [])

  const tratar = useCallback(
    (falha) => {
      if (falha instanceof ErroApi && falha.status === 401) {
        guardar(null)
        setErro('Seu acesso expirou. Entre de novo para ver os favoritos.')
      } else setErro(falha.message)
    },
    [guardar],
  )

  useEffect(() => {
    if (!sessao) return
    let ativo = true
    setErro(null)
    servico.listarFavoritos(sessao.token).then(
      (lista) => ativo && setFavoritos(lista),
      (falha) => ativo && tratar(falha),
    )
    return () => {
      ativo = false
    }
  }, [sessao, tentativa, tratar])

  const valor = useMemo(() => {
    const favoritoDe = (alvo) => favoritos?.find((f) => ('linhaId' in alvo ? f.linhaId === alvo.linhaId : f.paradaId === alvo.paradaId))
    return {
      sessao,
      favoritos: sessao ? favoritos : undefined,
      erro,
      async entrar(email, senha) {
        const nova = await servico.entrar(email, senha)
        setErro(null)
        guardar(nova)
      },
      async cadastrar(email, senha) {
        const nova = await servico.cadastrar(email, senha)
        if (nova) {
          setErro(null)
          guardar(nova)
        }
        return nova !== null
      },
      // Contas prontas da versão de apresentação: entra direto, sem digitar nada.
      async entrarComoTeste(papel) {
        const email = papel === 'motorista' ? 'motorista@unirota.teste' : 'aluno@unirota.teste'
        let nova
        try {
          nova = await servico.entrar(email, 'teste123')
        } catch {
          nova = await servico.cadastrar(email, 'teste123')
        }
        setErro(null)
        guardar(nova)
      },
      sair() {
        setErro(null)
        guardar(null)
      },
      favoritoDe,
      async alternarFavorito(alvo) {
        if (!sessao) return
        setErro(null)
        try {
          const existente = favoritoDe(alvo)
          if (existente) {
            await servico.removerFavorito(sessao.token, existente.id)
            setFavoritos((lista) => lista?.filter((f) => f.id !== existente.id))
          } else {
            const novo = await servico.adicionarFavorito(sessao.token, alvo)
            setFavoritos((lista) => [...(lista ?? []).filter((f) => f.id !== novo.id), novo])
          }
        } catch (falha) {
          tratar(falha)
        }
      },
      recarregarFavoritos: () => setTentativa((n) => n + 1),
    }
  }, [sessao, favoritos, erro, guardar, tratar])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useConta() {
  const conta = useContext(Contexto)
  if (!conta) throw new Error('useConta precisa estar dentro de ProvedorConta')
  return conta
}
