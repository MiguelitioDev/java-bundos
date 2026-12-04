const supabase = require("../config/database");

const MODULOS = ["externo", "interno"];

// ?modulo=externo ou ?modulo=interno filtra a lista
function aplicarModulo(consulta, req, coluna = "modulo") {
  const { modulo } = req.query;
  return MODULOS.includes(modulo) ? consulta.eq(coluna, modulo) : consulta;
}

async function listarLinhas(req, res) {
  try {
    const { data, error } = await aplicarModulo(
      supabase.from("linhas").select("id, modulo, codigo, nome, sentido, cor"),
      req,
    ).order("codigo");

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
      .filter((item) => item.paradas)
      .map((item) => ({ ...item.paradas, ordem: item.ordem }));

    const { data: horarios, error: erroHorarios } = await supabase
      .from("horarios")
      .select("parada_id, hora, dias")
      .eq("linha_id", id)
      .order("hora");

    if (erroHorarios) {
      console.error(erroHorarios);

      return res.status(500).json({
        error: "Erro ao buscar horários",
      });
    }

    const linha = {
      id: data.id,
      modulo: data.modulo,
      codigo: data.codigo,
      nome: data.nome,
      sentido: data.sentido,
      cor: data.cor,
      trajeto: data.trajeto ?? [],
      paradas,
      horarios: horarios.map((h) => ({
        paradaId: h.parada_id,
        hora: h.hora.slice(0, 5),
        dias: h.dias,
      })),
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
    const { data, error } = await aplicarModulo(
      supabase.from("paradas").select("id, modulo, nome, lat, lng"),
      req,
    );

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
