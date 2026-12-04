const express = require("express");
const router = express.Router();

const motoristaControl = require("../controlador/motoristaControl");

const {
  autenticar,
  somenteMotorista,
} = require("../middleware/authMiddleware");

router.get("/veiculos", autenticar, somenteMotorista, motoristaControl.listarVeiculos);
router.get("/corridas", autenticar, somenteMotorista, motoristaControl.listarChamados);

module.exports = router;
