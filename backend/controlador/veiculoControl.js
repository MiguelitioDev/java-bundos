const supabase = require("../config/database");

async function listarVeiculos(req, res) {
  try {
    const { data, error } = await supabase.from("veiculos").select(`
                id,
                linha_id,
                nome,
                tipo,
                lat,
                lng,
                em_movimento,
                atualizado_em
            `);

    if (error) {
      console.error(error);

      return res.status(500).json({
        error: "Erro ao buscar veículos",
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro interno ao buscar veículos",
    });
  }
}

async function atualizarPosicao(req, res) {
  try {
    const { lat, lng } = req.body;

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

    const { data: veiculo, error: erroBusca } = await req.supabase
      .from("veiculos")
      .select("id")
      .eq("motorista_id", req.user.id)
      .maybeSingle();

    if (erroBusca) {
      console.error(erroBusca);

      return res.status(500).json({
        error: "Erro ao localizar veículo do motorista",
      });
    }

    if (!veiculo) {
      return res.status(404).json({
        error: "Nenhum veículo associado a este motorista",
      });
    }

    const { error: erroAtualizacao } = await req.supabase
      .from("veiculos")
      .update({
        lat,
        lng,
        em_movimento: true,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", veiculo.id);

    if (erroAtualizacao) {
      console.error(erroAtualizacao);

      return res.status(500).json({
        error: "Erro ao atualizar posição",
      });
    }

    return res.status(200).json({
      mensagem: "Posição atualizada com sucesso",
      veiculo: veiculo.id,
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
    const { data: veiculo, error: erroBusca } = await req.supabase
      .from("veiculos")
      .select("id")
      .eq("motorista_id", req.user.id)
      .maybeSingle();

    if (erroBusca) {
      console.error(erroBusca);

      return res.status(500).json({
        error: "Erro ao localizar veículo",
      });
    }

    if (!veiculo) {
      return res.status(404).json({
        error: "Nenhum veículo associado a este motorista",
      });
    }

    const { error } = await req.supabase
      .from("veiculos")
      .update({
        em_movimento: false,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", veiculo.id);

    if (error) {
      console.error(error);

      return res.status(500).json({
        error: "Erro ao encerrar compartilhamento",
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

module.exports = {
  listarVeiculos,
  atualizarPosicao,
  encerrarCompartilhamento,
};
