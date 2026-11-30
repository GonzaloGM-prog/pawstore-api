import { Router } from "express";
import { buscarRazas, obtenerRaza } from "../controllers/razaController.js";
import { proteger } from "../middlewares/proteger.js";
import { validar } from "../middlewares/validar.js";
import { buscarRazaSchema } from "../validators/razaValidators.js";

const router = Router();

// Requieren sesión: así nadie de afuera gasta las consultas gratuitas de nuestra clave
router.get("/", proteger, validar(buscarRazaSchema, "query"), buscarRazas);
router.get("/:id", proteger, obtenerRaza);

export default router;
