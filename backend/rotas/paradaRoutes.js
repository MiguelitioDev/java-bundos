const express = require("express");
const router = express.Router();

const linhaControl = require("../controlador/linhaControl");

router.get("/", linhaControl.listarParadas);

module.exports = router;
