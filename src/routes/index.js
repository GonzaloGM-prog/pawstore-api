import { Router } from "express";
import authRoutes from "./authRoutes.js";
import usuarioRoutes from "./usuarioRoutes.js";
import categoriaRoutes from "./categoriaRoutes.js";
import productoRoutes from "./productoRoutes.js";
import perfilRoutes from "./perfilRoutes.js";
import razaRoutes from "./razaRoutes.js";
import pedidoRoutes from "./pedidoRoutes.js";

const router = Router();

// Cada grupo de rutas cuelga de /api
router.use("/auth", authRoutes);
router.use("/usuarios", usuarioRoutes);
router.use("/categorias", categoriaRoutes);
router.use("/productos", productoRoutes);
router.use("/perfiles", perfilRoutes);
router.use("/razas", razaRoutes);
router.use("/pedidos", pedidoRoutes);

export default router;
