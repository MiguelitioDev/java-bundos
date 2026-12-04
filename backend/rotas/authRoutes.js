const express = require("express");
const router = express.Router();

const authControl = require("../controlador/authControl");

router.post("/login", authControl.login);

module.exports = router;
