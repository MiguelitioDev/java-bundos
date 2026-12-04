const express = require("express");
const router = express.Router();

const veiculoControl = require("../controlador/veiculoControl");

const {
  autenticar,
  somenteMotorista,
} = require("../middleware/authMiddleware");

router.get("/", veiculoControl.listarVeiculos);

router.put(
  "/:id/posicao",
  autenticar,
  somenteMotorista,
  veiculoControl.atualizarPosicao,
);

router.delete(
  "/:id/posicao",
  autenticar,
  somenteMotorista,
  veiculoControl.encerrarCompartilhamento,
);

module.exports = router;
