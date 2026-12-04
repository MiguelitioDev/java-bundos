const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(process.env.URL, process.env.API, {
  auth: {
    persistSession: false,
  },
});

module.exports = supabase;
