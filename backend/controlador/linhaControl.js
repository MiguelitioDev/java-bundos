const supabase = require("../config/database");

async function listarLinhas(req, res) {
  try {
    const { data, error } = await supabase
      .from("linhas")
      .select("id, modulo, codigo, nome, sentido, cor, trajeto");

    if (error) {
      console.error(error);

      return res.status(500).json({
        error: "Erro ao buscar linhas",
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro interno ao buscar linhas",
    });
  }
}

async function buscarLinhaPorId(req, res) {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("linhas")
      .select(
        `
        id,
        modulo,
        codigo,
        nome,
        sentido,
        cor,
        trajeto,
        linha_paradas (
          ordem,
          paradas (
            id,
            nome,
            lat,
            lng
          )
        )
      `,
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error(error);

      return res.status(500).json({
        error: "Erro ao buscar linha",
      });
    }

    if (!data) {
      return res.status(404).json({
        error: "Linha não encontrada",
      });
    }

    const paradas = (data.linha_paradas ?? [])
      .sort((a, b) => a.ordem - b.ordem)
      .map((item) => item.paradas)
      .filter(Boolean);

    const linha = {
      id: data.id,
      modulo: data.modulo,
      codigo: data.codigo,
      nome: data.nome,
      sentido: data.sentido,
      cor: data.cor,
      trajeto: data.trajeto,
      paradas,
    };

    return res.status(200).json(linha);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro interno ao buscar linha",
    });
  }
}

async function listarParadas(req, res) {
  try {
    const { data, error } = await supabase
      .from("paradas")
      .select("id, modulo, nome, lat, lng");

    if (error) {
      console.error(error);

      return res.status(500).json({
        error: "Erro ao buscar paradas",
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro interno ao buscar paradas",
    });
  }
}

module.exports = {
  listarLinhas,
  buscarLinhaPorId,
  listarParadas,
};
