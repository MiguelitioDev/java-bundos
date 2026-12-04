const { createClient } = require("@supabase/supabase-js");

async function login(req, res) {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({
        error: "Email e senha são obrigatórios",
      });
    }

    const supabase = createClient(process.env.URL, process.env.API, {
      auth: {
        persistSession: false,
      },
    });

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    });

    if (error) {
      console.error("Erro do Supabase:", error);

      return res.status(401).json({
        error: "Falha na autenticação",
        detalhe: error.message,
        codigo: error.code,
      });
    }
    return res.status(200).json({
      mensagem: "Login realizado com sucesso",
      token: data.session.access_token,
      usuario: {
        id: data.user.id,
        email: data.user.email,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro interno ao realizar login",
    });
  }
}

module.exports = { login };
