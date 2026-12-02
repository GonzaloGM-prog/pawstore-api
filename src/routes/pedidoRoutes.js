import { Router } from "express";
import {
  crearPedido,
  misPedidos,
  obtenerPedido,
  listarPedidos,
  cambiarEstado,
  confirmarPago,
  cancelarMiPedido,
} from "../controllers/pedidoController.js";
import { proteger } from "../middlewares/proteger.js";
import { soloAdmin } from "../middlewares/roles.js";
import { validar } from "../middlewares/validar.js";
import {
  crearPedidoSchema,
  cambiarEstadoSchema,
  confirmarPagoSchema,
  filtrosPedidoSchema,
} from "../validators/pedidoValidators.js";

const router = Router();

// Para comprar hay que iniciar sesión: todas las rutas de pedidos pasan por "proteger"
router.use(proteger);

router.post("/", validar(crearPedidoSchema), crearPedido);
router.get("/mios", misPedidos); // va antes de "/:id" para que "mios" no se confunda con un id
router.get("/", soloAdmin, validar(filtrosPedidoSchema, "query"), listarPedidos);
router.get("/:id", obtenerPedido);
router.patch("/:id/cancelar", cancelarMiPedido); // el dueño cancela su pedido (el control de dueño está en el controlador)

// Solo admin
router.patch("/:id/estado", soloAdmin, validar(cambiarEstadoSchema), cambiarEstado);
router.patch("/:id/pago", soloAdmin, validar(confirmarPagoSchema), confirmarPago);

export default router;