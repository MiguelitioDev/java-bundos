require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

const supabase = require("./config/database");

const authRoutes = require("./rotas/authRoutes");
const linhaRoutes = require("./rotas/linhaRoutes");
const paradaRoutes = require("./rotas/paradaRoutes");
const veiculoRoutes = require("./rotas/veiculoRoutes");
const motoristaRoutes = require("./rotas/motoristaRoutes");
const corridaRoutes = require("./rotas/corridaRoutes");
const favoritoRoutes = require("./rotas/favoritoRoutes");
const avaliacaoRoutes = require("./rotas/avaliacaoRoutes");

const { autenticar, somenteMotorista } = require("./middleware/authMiddleware");

// Middlewares globais
app.use(express.json());

app.use(
  cors({
    origin: [process.env.FRONT_URL, "http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  }),
);

// Rota de saúde
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

// Teste de conexão com Supabase
app.get("/health/supabase", async (req, res) => {
  const { data, error } = await supabase.from("linhas").select("id").limit(1);

  if (error) {
    console.error(error);

    return res.status(500).json({
      error: "Erro ao consultar o Supabase",
    });
  }

  return res.status(200).json({
    status: "conectado",
    linhasEncontradas: data.length,
  });
});

// Rotas da aplicação
app.use("/auth", authRoutes);
app.use("/linhas", linhaRoutes);
app.use("/paradas", paradaRoutes);
app.use("/veiculos", veiculoRoutes);

app.use("/motorista", motoristaRoutes);
app.use("/corridas", corridaRoutes);
app.use("/favoritos", favoritoRoutes);
app.use("/avaliacoes", avaliacaoRoutes);

// Inicialização do servidor (na Vercel quem inicia é a própria plataforma)
const PORT = process.env.PORT || process.env.PORTA || 3000;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
  });
}

module.exports = app;
