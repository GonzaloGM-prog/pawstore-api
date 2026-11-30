import { Router } from "express";
import { editarMiPerfil, listarUsuarios } from "../controllers/usuarioController.js";
import { proteger } from "../middlewares/proteger.js";
import { soloAdmin } from "../middlewares/roles.js";
import { validar } from "../middlewares/validar.js";
import { editarPerfilSchema } from "../validators/usuarioValidators.js";

const router = Router();

router.get("/", proteger, soloAdmin, listarUsuarios);
router.put("/me", proteger, validar(editarPerfilSchema), editarMiPerfil);

export default router;
