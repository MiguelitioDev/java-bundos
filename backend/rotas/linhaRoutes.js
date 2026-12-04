const express = require("express");
const router = express.Router();

const linhaControl = require("../controlador/linhaControl");

router.get("/", linhaControl.listarLinhas);
router.get("/:id", linhaControl.buscarLinhaPorId);

module.exports = router;
