const { createClient } = require("@supabase/supabase-js");

async function autenticar(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Token de autenticação não informado",
      });
    }

    const token = authHeader.split(" ")[1];

    const supabase = createClient(process.env.URL, process.env.API, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        persistSession: false,
      },
    });

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({
        error: "Token inválido ou expirado",
      });
    }

    req.user = data.user;
    req.token = token;
    req.supabase = supabase;

    next();
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao validar autenticação",
    });
  }
}

async function somenteMotorista(req, res, next) {
  try {
    const { data, error } = await req.supabase
      .from("perfis")
      .select("papel")
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (error) {
      console.error(error);

      return res.status(500).json({
        error: "Erro ao verificar perfil do usuário",
      });
    }

    if (!data || data.papel !== "motorista") {
      return res.status(403).json({
        error: "Acesso permitido somente para motoristas",
      });
    }

    next();
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao verificar autorização",
    });
  }
}

// Usa o login se o token vier; sem token, segue como visitante.
function autenticarOpcional(req, res, next) {
  if (!req.headers.authorization) return next();
  return autenticar(req, res, next);
}

module.exports = {
  autenticar,
  autenticarOpcional,
  somenteMotorista,
};
