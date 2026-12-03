import Pedido, { TRANSICIONES, SUCURSAL_RETIRO } from "../models/Pedido.js";
import Producto from "../models/Producto.js";
import { ErrorApp } from "../utils/ErrorApp.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { obtenerPerfilPropio } from "../utils/perfiles.js";
import { esCompatible } from "../utils/compatibilidad.js";
import { simularPago } from "../utils/pagoSimulado.js";

const redondear = (numero) => Math.round(numero * 100) / 100;

// ---------- Funciones auxiliares de crearPedido ----------

// Busca en la base los productos del pedido. Si alguno no existe o está desactivado, corta con 404.
async function cargarProductos(items) {
  const ids = [...new Set(items.map((item) => item.productoId))];
  const encontrados = await Producto.find({ _id: { $in: ids } });
  const porId = new Map(encontrados.map((producto) => [producto._id.toString(), producto]));

  for (const id of ids) {
    const producto = porId.get(id);
    if (!producto) throw new ErrorApp("Un producto del pedido no existe.", 404);
    if (!producto.activo) throw new ErrorApp(`"${producto.nombre}" ya no está disponible.`, 404);
  }
  return porId;
}

// Busca los perros del pedido y comprueba que sean del usuario (404 si no existe, 403 si es de otra persona).
async function cargarPerfiles(items, usuario) {
  const ids = [...new Set(items.map((item) => item.perfilId))];
  const porId = new Map();
  for (const id of ids) porId.set(id, await obtenerPerfilPropio(id, usuario));
  return porId;
}

// Resta el stock de cada producto. La condición "stock >= cantidad" va DENTRO de la operación:
// así, aunque dos personas compren a la vez, nunca se vende más de lo que hay.
// Si alguno falla, se devuelve lo que ya se había restado.
async function descontarStock(cantidadPorProducto) {
  const hechos = [];
  for (const [id, cantidad] of cantidadPorProducto) {
    const actualizado = await Producto.findOneAndUpdate(
      { _id: id, activo: true, stock: { $gte: cantidad } },
      { $inc: { stock: -cantidad } }
    );
    if (!actualizado) {
      await devolverStock(hechos);
      throw new ErrorApp("El stock cambió mientras comprabas. Revisá tu carrito e intentá de nuevo.", 409);
    }
    hechos.push([id, cantidad]);
  }
}

async function devolverStock(pares) {
  for (const [id, cantidad] of pares) {
    await Producto.updateOne({ _id: id }, { $inc: { stock: cantidad } });
  }
}

// ---------- Endpoints ----------

// POST /api/pedidos  (token)
// El cliente manda solo ids y cantidades. El servidor busca los precios, calcula el total,
// aplica la regla de compatibilidad, controla el stock y recién entonces crea el pedido.
export const crearPedido = asyncHandler(async (req, res) => {
  const { items, tipoEntrega, direccionEnvio, metodoPago, ultimosDigitos } = req.body;

  const productos = await cargarProductos(items);
  const perfiles = await cargarPerfiles(items, req.usuario);

  // 1) Armar cada línea con los datos REALES de la base y validar la compatibilidad
  const lineas = [];
  const cantidadPorProducto = new Map();

  for (const item of items) {
    const producto = productos.get(item.productoId);
    const perfil = perfiles.get(item.perfilId);

    const { compatible, motivo } = esCompatible(perfil, producto);
    if (!compatible) throw new ErrorApp(motivo, 400); // se rechaza el pedido entero

    lineas.push({
      producto: producto._id,
      nombre: producto.nombre,
      precioUnitario: producto.precio,
      cantidad: item.cantidad,
      subtotal: redondear(producto.precio * item.cantidad),
      perfil: perfil._id,
      perfilNombre: perfil.nombre,
    });

    // Un mismo producto puede estar para dos perros: el stock se controla con el total pedido
    const acumulado = cantidadPorProducto.get(item.productoId) || 0;
    cantidadPorProducto.set(item.productoId, acumulado + item.cantidad);
  }

  // 2) Controlar que alcance el stock
  for (const [id, cantidad] of cantidadPorProducto) {
    const producto = productos.get(id);
    if (producto.stock < cantidad) {
      throw new ErrorApp(`No hay stock suficiente de "${producto.nombre}" (disponible: ${producto.stock}).`, 409);
    }
  }

  // 3) Pago simulado. Si la tarjeta es rechazada, no se crea el pedido ni se toca el stock.
  const { estadoPago } = simularPago(metodoPago, ultimosDigitos);
  if (estadoPago === "rechazado") {
    throw new ErrorApp("El pago con tarjeta fue rechazado (simulación). Probá con otra tarjeta o con otro método.", 402);
  }

  // 4) Descontar stock y guardar el pedido
  await descontarStock(cantidadPorProducto);
  try {
    const total = redondear(lineas.reduce((suma, linea) => suma + linea.subtotal, 0));
    const pedido = await Pedido.create({
      usuario: req.usuario._id,
      items: lineas,
      total,
      tipoEntrega,
      // Con envío se guarda la dirección; con retiro, la sucursal donde retirarlo
      direccionEnvio: tipoEntrega === "envio" ? direccionEnvio : "",
      lugarRetiro: tipoEntrega === "retiro" ? SUCURSAL_RETIRO : "",
      metodoPago,
      estadoPago,
    });
    res.status(201).json({ mensaje: "Pedido creado.", pedido });
  } catch (error) {
    await devolverStock(cantidadPorProducto); // si falló al guardar, el stock vuelve a su lugar
    throw error;
  }
});

// GET /api/pedidos/mios  (token): los pedidos del usuario de la sesión
export const misPedidos = asyncHandler(async (req, res) => {
  const pedidos = await Pedido.find({ usuario: req.usuario._id }).sort({ createdAt: -1 });
  res.json({ total: pedidos.length, pedidos });
});

// GET /api/pedidos/:id  (token): lo puede ver su dueño o un admin
export const obtenerPedido = asyncHandler(async (req, res) => {
  const pedido = await Pedido.findById(req.params.id);
  if (!pedido) throw new ErrorApp("El pedido no existe.", 404);

  const esDueno = pedido.usuario.equals(req.usuario._id);
  if (!esDueno && req.usuario.rol !== "admin") throw new ErrorApp("Ese pedido no te pertenece.", 403);

  res.json({ pedido });
});

// GET /api/pedidos  (admin): todos los pedidos, con filtro por estado y paginado
export const listarPedidos = asyncHandler(async (req, res) => {
  const { estado, page, limit } = req.consulta;
  const filtro = estado ? { estado } : {};

  const [pedidos, total] = await Promise.all([
    Pedido.find(filtro)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("usuario", "nombre email"),
    Pedido.countDocuments(filtro),
  ]);

  res.json({
    pedidos,
    paginacion: { total, pagina: page, limite: limit, totalPaginas: Math.max(1, Math.ceil(total / limit)) },
  });
});

// PATCH /api/pedidos/:id/estado  (admin)
// Solo se permiten los cambios de la tabla TRANSICIONES. Al cancelar, el stock vuelve al producto.
export const cambiarEstado = asyncHandler(async (req, res) => {
  const pedido = await Pedido.findById(req.params.id);
  if (!pedido) throw new ErrorApp("El pedido no existe.", 404);

  const nuevo = req.body.estado;
  if (!TRANSICIONES[pedido.estado].includes(nuevo)) {
    throw new ErrorApp(`No se puede pasar un pedido de "${pedido.estado}" a "${nuevo}".`, 409);
  }

  if (nuevo === "cancelado") {
    await devolverStock(pedido.items.map((item) => [item.producto, item.cantidad]));
  }

  pedido.estado = nuevo;
  await pedido.save();
  res.json({ pedido });
});

// PATCH /api/pedidos/:id/cancelar  (token, solo el dueño)
// El cliente puede cancelar su propio pedido mientras esté "pendiente" o "preparando" (misma tabla TRANSICIONES).
// Al cancelar, el stock vuelve al producto. Si ya se había pagado con tarjeta, el reembolso sería parte de una pasarela real.
export const cancelarMiPedido = asyncHandler(async (req, res) => {
  const pedido = await Pedido.findById(req.params.id);
  if (!pedido) throw new ErrorApp("El pedido no existe.", 404);
  if (!pedido.usuario.equals(req.usuario._id)) throw new ErrorApp("Ese pedido no te pertenece.", 403);

  if (!TRANSICIONES[pedido.estado].includes("cancelado")) {
    throw new ErrorApp(`Un pedido "${pedido.estado}" ya no se puede cancelar.`, 409);
  }

  await devolverStock(pedido.items.map((item) => [item.producto, item.cantidad]));
  pedido.estado = "cancelado";
  await pedido.save();
  res.json({ mensaje: "Pedido cancelado. El stock fue devuelto.", pedido });
});

// PATCH /api/pedidos/:id/pago  (admin): confirma que llegó el efectivo o la transferencia
export const confirmarPago = asyncHandler(async (req, res) => {
  const pedido = await Pedido.findById(req.params.id);
  if (!pedido) throw new ErrorApp("El pedido no existe.", 404);
  if (pedido.estado === "cancelado") throw new ErrorApp("El pedido está cancelado.", 409);
  if (pedido.estadoPago === "pagado") throw new ErrorApp("El pago de este pedido ya figura como pagado.", 409);

  pedido.estadoPago = "pagado";
  await pedido.save();
  res.json({ pedido });
});