const { createClient } = require("@supabase/supabase-js");

const url = process.env.SUPABASE_URL || process.env.URL;
const chave =
  process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || process.env.API;

if (!url || !chave) {
  throw new Error(
    "Configure SUPABASE_URL e SUPABASE_ANON_KEY (ou URL e API) no .env ou nas variáveis da hospedagem",
  );
}

function criarCliente(token) {
  return createClient(url, chave, {
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    auth: { persistSession: false },
  });
}

const supabase = criarCliente();

module.exports = supabase;
module.exports.criarCliente = criarCliente;
