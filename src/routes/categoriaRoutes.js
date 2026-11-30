import { Router } from "express";
import {
  listarCategorias,
  crearCategoria,
  editarCategoria,
  desactivarCategoria,
} from "../controllers/categoriaController.js";
import { proteger, autenticacionOpcional } from "../middlewares/proteger.js";
import { soloAdmin } from "../middlewares/roles.js";
import { validar } from "../middlewares/validar.js";
import { crearCategoriaSchema, editarCategoriaSchema } from "../validators/categoriaValidators.js";

const router = Router();

// Público (con sesión de admin se pueden ver también las desactivadas)
router.get("/", autenticacionOpcional, listarCategorias);

// Solo admin
router.post("/", proteger, soloAdmin, validar(crearCategoriaSchema), crearCategoria);
router.put("/:id", proteger, soloAdmin, validar(editarCategoriaSchema), editarCategoria);
router.delete("/:id", proteger, soloAdmin, desactivarCategoria);

export default router;
