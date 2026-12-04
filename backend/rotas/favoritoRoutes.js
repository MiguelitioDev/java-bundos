const express = require("express");
const router = express.Router();

const favoritoControl = require("../controlador/favoritoControl");
const { autenticar } = require("../middleware/authMiddleware");

router.get("/", autenticar, favoritoControl.listarFavoritos);
router.post("/", autenticar, favoritoControl.adicionarFavorito);
router.delete("/:id", autenticar, favoritoControl.removerFavorito);

module.exports = router;
