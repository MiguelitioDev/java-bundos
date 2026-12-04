// Chamados do carrinho feitos pelo passageiro.
// Aceitar, concluir e cancelar ficam em PATCH /corridas/:id (motoristaControl).

const CAMPOS = "id, origem_id, destino_id, status, veiculo_id, criada_em";

function formatarChamado(corrida) {
  return {
    id: corrida.id,
    origemId: corrida.origem_id,
    destinoId: corrida.destino_id,
    status: corrida.status,
    veiculoId: corrida.veiculo_id,
    criadaEm: corrida.criada_em,
  };
}

// GET /corridas: chamados do usuário, mais novo primeiro
async function listarCorridas(req, res) {
  try {
    const { data, error } = await req.supabase
      .from("corridas")
      .select(CAMPOS)
      .eq("user_id", req.user.id)
      .order("criada_em", { ascending: false });

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao buscar chamados" });
    }

    return res.status(200).json(data.map(formatarChamado));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno ao buscar chamados" });
  }
}

// POST /corridas: { origemId, destinoId }
async function criarCorrida(req, res) {
  try {
    const { origemId, destinoId } = req.body ?? {};

    if (!origemId || !destinoId) {
      return res.status(400).json({ error: "Informe a parada de origem e a de destino" });
    }

    if (origemId === destinoId) {
      return res.status(400).json({ error: "A origem e o destino precisam ser diferentes" });
    }

    const { data: paradas, error: erroParadas } = await req.supabase
      .from("paradas")
      .select("id, modulo")
      .in("id", [origemId, destinoId]);

    if (erroParadas) {
      console.error(erroParadas);
      return res.status(500).json({ error: "Erro ao conferir as paradas" });
    }

    if (paradas.length !== 2 || paradas.some((p) => p.modulo !== "interno")) {
      return res.status(400).json({ error: "Escolha paradas do campus" });
    }

    const { data, error } = await req.supabase
      .from("corridas")
      .insert({ user_id: req.user.id, origem_id: origemId, destino_id: destinoId })
      .select(CAMPOS)
      .single();

    if (error) {
      // índice único: só um chamado ativo por usuário
      if (error.code === "23505") {
        return res.status(409).json({ error: "Você já tem um chamado em andamento" });
      }
      console.error(error);
      return res.status(500).json({ error: "Erro ao criar chamado" });
    }

    return res.status(201).json(formatarChamado(data));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno ao criar chamado" });
  }
}

module.exports = { listarCorridas, criarCorrida };
