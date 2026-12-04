const { createClient } = require("@supabase/supabase-js");

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email e senha são obrigatórios",
      });
    }

    const supabase = createClient(process.env.URL, process.env.API, {
      auth: {
        persistSession: false,
      },
    });

    // Autenticação
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(401).json({
        error: "Falha na autenticação",
      });
    }

    // Consulta do perfil usando o mesmo cliente e o token recebido
    const { data: perfil, error: erroPerfil } = await supabase
      .from("perfis")
      .select("papel")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (erroPerfil) {
      console.error(erroPerfil);

      return res.status(500).json({
        error: "Erro ao consultar perfil do usuário",
      });
    }

    if (!perfil) {
      return res.status(403).json({
        error: "Usuário não possui perfil cadastrado",
      });
    }

    return res.status(200).json({
      token: data.session.access_token,
      user: {
        id: data.user.id,
        email: data.user.email,
        papel: perfil.papel,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro interno ao realizar login",
    });
  }
}

async function cadastro(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email e senha são obrigatórios",
      });
    }

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        error: "Email e senha devem ser textos",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: "A senha deve ter pelo menos 6 caracteres",
      });
    }

    const supabase = createClient(process.env.URL, process.env.API, {
      auth: {
        persistSession: false,
      },
    });

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (error) {
      console.error("Erro no cadastro Supabase:", error);

      return res.status(400).json({
        error: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
    }

    return res.status(201).json({
      mensagem: "Conta criada com sucesso",
      token: data.session?.access_token ?? null,
      user: {
        id: data.user.id,
        email: data.user.email,
        papel: "passageiro",
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro interno ao criar conta",
    });
  }
}

module.exports = { login, cadastro };
