import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useConta } from '../contextos/Conta'
import { servico } from '../services'

/** Botões para entrar como aluno ou motorista sem digitar nada (só na versão de apresentação). */
export function AcessoTeste({ className = '' }) {
  const { entrarComoTeste } = useConta()
  const navegar = useNavigate()
  const [enviando, setEnviando] = useState(null)
  const [falha, setFalha] = useState(null)

  if (!servico.modoDemonstracao) return null

  async function entrar(papel) {
    setEnviando(papel)
    setFalha(null)
    try {
      await entrarComoTeste(papel)
      navegar(papel === 'motorista' ? '/motorista' : '/chamar', { replace: true })
    } catch (erro) {
      setFalha(erro.message)
    } finally {
      setEnviando(null)
    }
  }

  return (
    <section aria-labelledby="titulo-teste" className={`rounded-lg bg-nevoa p-5 ${className}`}>
      <h2 id="titulo-teste" className="text-lg font-extrabold">
        Testar agora
      </h2>
      <p className="mt-1 text-sm">Entre com uma conta pronta. Para testar o carrinho, abra uma janela como aluno e outra como motorista.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className="botao botao-principal" disabled={!!enviando} onClick={() => entrar('aluno')}>
          {enviando === 'aluno' ? 'Entrando…' : 'Entrar como aluno'}
        </button>
        <button type="button" className="botao botao-claro" disabled={!!enviando} onClick={() => entrar('motorista')}>
          {enviando === 'motorista' ? 'Entrando…' : 'Entrar como motorista'}
        </button>
      </div>
      {falha && (
        <p role="alert" className="mt-3 font-semibold text-alerta">
          {falha}
        </p>
      )}
    </section>
  )
}
