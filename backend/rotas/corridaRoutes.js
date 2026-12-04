const express = require("express");
const router = express.Router();

const corridaControl = require("../controlador/corridaControl");
const motoristaControl = require("../controlador/motoristaControl");
const { autenticar } = require("../middleware/authMiddleware");

router.get("/", autenticar, corridaControl.listarCorridas);
router.post("/", autenticar, corridaControl.criarCorrida);
router.patch("/:id", autenticar, motoristaControl.atualizarChamado);

module.exports = router;
