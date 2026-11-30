import { Router } from "express";
import {
  listarProductos,
  obtenerProducto,
  crearProducto,
  editarProducto,
  desactivarProducto,
} from "../controllers/productoController.js";
import { proteger, autenticacionOpcional } from "../middlewares/proteger.js";
import { soloAdmin } from "../middlewares/roles.js";
import { validar } from "../middlewares/validar.js";
import {
  crearProductoSchema,
  editarProductoSchema,
  filtrosProductoSchema,
} from "../validators/productoValidators.js";

const router = Router();

// Públicas: cualquiera puede ver el catálogo (con sesión de admin se ven también los inactivos)
router.get("/", autenticacionOpcional, validar(filtrosProductoSchema, "query"), listarProductos);
router.get("/:id", autenticacionOpcional, obtenerProducto);

// Solo admin
router.post("/", proteger, soloAdmin, validar(crearProductoSchema), crearProducto);
router.put("/:id", proteger, soloAdmin, validar(editarProductoSchema), editarProducto);
router.delete("/:id", proteger, soloAdmin, desactivarProducto);

export default router;
