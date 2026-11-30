import { Router } from "express";
import { registro, login, me } from "../controllers/authController.js";
import { proteger } from "../middlewares/proteger.js";
import { validar } from "../middlewares/validar.js";
import { registroSchema, loginSchema } from "../validators/authValidators.js";

const router = Router();

// Cada ruta es una cadena de pasos: primero se valida / protege, al final corre el controlador
router.post("/registro", validar(registroSchema), registro);
router.post("/login", validar(loginSchema), login);
router.get("/me", proteger, me);

export default router;
