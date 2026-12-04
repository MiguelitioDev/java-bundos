import { servico } from '../services'
import { useRepetir } from './useRepetir'

const INTERVALO_MS = servico.modoDemonstracao ? 2000 : 5000

export function useVeiculos(modulo) {
  const { dados, erro } = useRepetir(() => servico.listarVeiculos(modulo), INTERVALO_MS, modulo ?? 'todos')
  return { veiculos: dados, erro }
}
