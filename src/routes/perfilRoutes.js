import { Router } from "express";
import {
  listarMisPerfiles,
  crearPerfil,
  obtenerPerfil,
  editarPerfil,
  eliminarPerfil,
} from "../controllers/perfilController.js";
import { verLista, agregarALista, quitarDeLista } from "../controllers/listaController.js";
import { proteger } from "../middlewares/proteger.js";
import { validar } from "../middlewares/validar.js";
import {
  crearPerfilSchema,
  editarPerfilPerroSchema,
  agregarAListaSchema,
} from "../validators/perfilValidators.js";

const router = Router();

// Todas las rutas de perfiles exigen sesión. Que el perfil sea del usuario se comprueba en cada controlador.
router.use(proteger);

router.get("/", listarMisPerfiles);
router.post("/", validar(crearPerfilSchema), crearPerfil);
router.get("/:id", obtenerPerfil);
router.put("/:id", validar(editarPerfilPerroSchema), editarPerfil);
router.delete("/:id", eliminarPerfil);

// Lista de deseos de un perfil
router.get("/:id/lista", verLista);
router.post("/:id/lista", validar(agregarAListaSchema), agregarALista);
router.delete("/:id/lista/:productoId", quitarDeLista);

export default router;
