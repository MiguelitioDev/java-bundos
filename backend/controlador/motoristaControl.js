// Controlador do motorista: veículos que ele pode dirigir e chamados do carrinho.
// Usa req.supabase (cliente com o token do usuário) para as regras de RLS valerem.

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

const CAMPOS_CHAMADO = "id, origem_id, destino_id, status, veiculo_id, criada_em";

// GET /motorista/veiculos
async function listarVeiculos(req, res) {
  try {
    const { data, error } = await req.supabase
      .from("veiculos")
      .select("id, linha_id, nome, tipo")
      .eq("tipo", "carrinho")
      .order("nome");

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao buscar veículos" });
    }

    const veiculos = data.map((v) => ({
      id: v.id,
      linhaId: v.linha_id,
      nome: v.nome,
      tipo: v.tipo,
    }));

    return res.status(200).json(veiculos);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno ao buscar veículos" });
  }
}

// GET /motorista/corridas: chamados aguardando e os aceitos por este motorista
async function listarChamados(req, res) {
  try {
    const { data, error } = await req.supabase
      .from("corridas")
      .select(CAMPOS_CHAMADO)
      .or(`status.eq.aguardando,and(status.eq.aceita,motorista_id.eq.${req.user.id})`)
      .neq("user_id", req.user.id)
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

// PATCH /corridas/:id
// Passageiro: cancela o próprio chamado (aguardando ou aceito).
// Motorista: aceita um chamado aguardando ou conclui o que ele aceitou.
async function atualizarChamado(req, res) {
  try {
    const { id } = req.params;
    const { status, veiculoId } = req.body ?? {};

    if (!["cancelada", "aceita", "concluida"].includes(status)) {
      return res.status(400).json({ error: "Status inválido" });
    }

    const { data: corrida, error: erroBusca } = await req.supabase
      .from("corridas")
      .select("id, user_id, status, motorista_id")
      .eq("id", id)
      .maybeSingle();

    if (erroBusca) {
      console.error(erroBusca);
      return res.status(500).json({ error: "Erro ao buscar chamado" });
    }

    if (!corrida) {
      return res.status(404).json({ error: "Chamado não encontrado" });
    }

    const ehDono = corrida.user_id === req.user.id;
    let mudancas;

    if (status === "cancelada") {
      if (!ehDono) {
        return res.status(403).json({ error: "Só quem fez o chamado pode cancelar" });
      }
      if (!["aguardando", "aceita"].includes(corrida.status)) {
        return res.status(409).json({ error: "Este chamado não pode mais ser cancelado" });
      }
      mudancas = { status };
    } else {
      const { data: perfil } = await req.supabase
        .from("perfis")
        .select("papel")
        .eq("user_id", req.user.id)
        .maybeSingle();

      if (perfil?.papel !== "motorista" || ehDono) {
        return res.status(403).json({ error: "Acesso permitido somente para motoristas" });
      }

      if (status === "aceita") {
        if (corrida.status !== "aguardando") {
          return res.status(409).json({ error: "Este chamado já foi aceito ou encerrado" });
        }
        if (!veiculoId) {
          return res.status(400).json({ error: "Informe o veículo para aceitar o chamado" });
        }
        mudancas = { status, veiculo_id: veiculoId, motorista_id: req.user.id };
      } else {
        if (corrida.status !== "aceita" || corrida.motorista_id !== req.user.id) {
          return res.status(409).json({ error: "Só o motorista que aceitou pode concluir" });
        }
        mudancas = { status };
      }
    }

    const { data, error } = await req.supabase
      .from("corridas")
      .update(mudancas)
      .eq("id", id)
      .eq("status", corrida.status) // evita dois motoristas aceitarem ao mesmo tempo
      .select(CAMPOS_CHAMADO)
      .maybeSingle();

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao atualizar chamado" });
    }

    if (!data) {
      return res.status(409).json({ error: "O chamado mudou enquanto você respondia. Atualize a tela." });
    }

    return res.status(200).json(formatarChamado(data));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno ao atualizar chamado" });
  }
}

module.exports = {
  listarVeiculos,
  listarChamados,
  atualizarChamado,
};
