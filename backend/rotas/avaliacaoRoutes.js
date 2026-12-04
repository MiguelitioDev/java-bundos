const express = require("express");
const router = express.Router();

const avaliacaoControl = require("../controlador/avaliacaoControl");
const { autenticarOpcional } = require("../middleware/authMiddleware");

router.post("/", autenticarOpcional, avaliacaoControl.enviarAvaliacao);

module.exports = router;
