// Favoritos do usuário: uma linha ou uma parada.

const formatar = (f) => ({ id: f.id, linhaId: f.linha_id, paradaId: f.parada_id });

// GET /favoritos
async function listarFavoritos(req, res) {
  try {
    const { data, error } = await req.supabase
      .from("favoritos")
      .select("id, linha_id, parada_id")
      .eq("user_id", req.user.id)
      .order("created_at");

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao buscar favoritos" });
    }

    return res.status(200).json(data.map(formatar));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno ao buscar favoritos" });
  }
}

// POST /favoritos: { linhaId } ou { paradaId }
async function adicionarFavorito(req, res) {
  try {
    const { linhaId, paradaId } = req.body ?? {};

    if (Boolean(linhaId) === Boolean(paradaId)) {
      return res.status(400).json({ error: "Informe uma linha ou uma parada" });
    }

    const { data, error } = await req.supabase
      .from("favoritos")
      .insert({ user_id: req.user.id, linha_id: linhaId ?? null, parada_id: paradaId ?? null })
      .select("id, linha_id, parada_id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({ error: "Este item já está nos favoritos" });
      }
      if (error.code === "23503") {
        return res.status(400).json({ error: "Linha ou parada não encontrada" });
      }
      console.error(error);
      return res.status(500).json({ error: "Erro ao salvar favorito" });
    }

    return res.status(201).json(formatar(data));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno ao salvar favorito" });
  }
}

// DELETE /favoritos/:id
async function removerFavorito(req, res) {
  try {
    const { data, error } = await req.supabase
      .from("favoritos")
      .delete()
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao remover favorito" });
    }

    if (!data) {
      return res.status(404).json({ error: "Favorito não encontrado" });
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno ao remover favorito" });
  }
}

module.exports = { listarFavoritos, adicionarFavorito, removerFavorito };
