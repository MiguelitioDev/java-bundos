const supabase = require("../config/database");

// POST /avaliacoes: { nota, comentario }. Login é opcional.
async function enviarAvaliacao(req, res) {
  try {
    const { nota, comentario } = req.body ?? {};

    if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
      return res.status(400).json({ error: "A nota deve ser de 1 a 5" });
    }

    const texto = typeof comentario === "string" ? comentario.trim() : "";

    if (texto.length > 500) {
      return res.status(400).json({ error: "O comentário pode ter até 500 caracteres" });
    }

    // Com login, grava quem avaliou; sem login, envia anônimo.
    const cliente = req.supabase ?? supabase;

    const { error } = await cliente.from("avaliacoes").insert({
      user_id: req.user?.id ?? null,
      nota,
      comentario: texto || null,
    });

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao enviar avaliação" });
    }

    return res.status(201).json({ mensagem: "Avaliação enviada" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Erro interno ao enviar avaliação" });
  }
}

module.exports = { enviarAvaliacao };
