const express = require("express");
const router = express.Router();

const authControl = require("../controlador/authControl");

router.post("/login", authControl.login);
router.post("/cadastro", authControl.cadastro);

module.exports = router;
