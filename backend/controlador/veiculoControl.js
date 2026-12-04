const supabase = require("../config/database");

async function atualizarPosicao(req, res) {
  try {
    const { lat, lng } = req.body;
    const { id } = req.params;

    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        error: "Latitude ou longitude inválida",
      });
    }

    const { data, error } = await req.supabase
      .from("veiculos")
      .update({
        lat,
        lng,
        em_movimento: true,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error(error);
      return res.status(500).json({
        error: "Erro ao atualizar posição",
      });
    }

    if (!data) {
      return res.status(404).json({
        error: "Veículo não encontrado",
      });
    }

    return res.status(200).json({
      mensagem: "Posição atualizada com sucesso",
      veiculo: data.id,
      lat,
      lng,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Erro interno ao atualizar posição",
    });
  }
}

async function encerrarCompartilhamento(req, res) {
  try {
    const { id } = req.params;

    const { data, error } = await req.supabase
      .from("veiculos")
      .update({
        em_movimento: false,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error(error);
      return res.status(500).json({
        error: "Erro ao encerrar compartilhamento",
      });
    }

    if (!data) {
      return res.status(404).json({
        error: "Veículo não encontrado",
      });
    }

    return res.status(200).json({
      mensagem: "Compartilhamento encerrado com sucesso",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Erro interno ao encerrar compartilhamento",
    });
  }
}

async function listarVeiculos(req, res) {
  try {
    let consulta = supabase
      .from("veiculos")
      .select(
        `
        id,
        linha_id,
        nome,
        tipo,
        lat,
        lng,
        em_movimento,
        atualizado_em,
        linhas!inner ( modulo )
      `,
      )
      .eq("em_movimento", true)
      .not("lat", "is", null)
      .not("lng", "is", null);

    if (["externo", "interno"].includes(req.query.modulo)) {
      consulta = consulta.eq("linhas.modulo", req.query.modulo);
    }

    const { data, error } = await consulta;

    if (error) {
      console.error(error);

      return res.status(500).json({
        error: "Erro ao buscar veículos",
      });
    }

    const veiculos = data.map((veiculo) => ({
      id: veiculo.id,
      linhaId: veiculo.linha_id,
      nome: veiculo.nome,
      tipo: veiculo.tipo,
      lat: veiculo.lat,
      lng: veiculo.lng,
      // sem posição nova há mais de 30 s, aparece como sem sinal
      estado:
        Date.now() - new Date(veiculo.atualizado_em).getTime() > 30000
          ? "sem_sinal"
          : "em_movimento",
      proximaParada: null,
      etaMin: null,
      atualizadoEm: veiculo.atualizado_em,
    }));

    return res.status(200).json(veiculos);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro interno ao buscar veículos",
    });
  }
}

module.exports = {
  listarVeiculos,
  atualizarPosicao,
  encerrarCompartilhamento,
};
