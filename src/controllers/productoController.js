import Producto from "../models/Producto.js";
import Categoria from "../models/Categoria.js";
import { ErrorApp } from "../utils/ErrorApp.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escaparRegex } from "../utils/escaparRegex.js";
import { condicionCompatible } from "../utils/compatibilidad.js";
import { obtenerPerfilPropio } from "../utils/perfiles.js";

// Orden elegido por el cliente -> orden de Mongo. El _id al final desempata para que el paginado sea estable.
const ORDENES = {
  novedad: { createdAt: -1, _id: -1 },
  precio_asc: { precio: 1, _id: 1 },
  precio_desc: { precio: -1, _id: 1 },
  popularidad: { vistas: -1, _id: 1 },
  nombre: { nombre: 1, _id: 1 },
};

// Al crear o mover un producto, la categoría tiene que existir y estar activa
async function verificarCategoria(categoriaId) {
  const categoria = await Categoria.findById(categoriaId);
  if (!categoria || !categoria.activa) {
    throw new ErrorApp("La categoría no existe o está desactivada.", 400, [
      { campo: "categoria", mensaje: "Elegí una categoría válida y activa" },
    ]);
  }
}

// GET /api/productos  (público)
// Filtros (todos opcionales y combinables): q, categoria, precioMin, precioMax, tamano, etapa, compatibleCon, orden, page, limit.
// Ya llegan validados y convertidos en req.consulta (ver validar(..., "query")).
export const listarProductos = asyncHandler(async (req, res) => {
  const { q, categoria, precioMin, precioMax, tamano, etapa, compatibleCon, orden, page, limit, incluirInactivos } =
    req.consulta;

  const esAdmin = req.usuario?.rol === "admin";
  const filtro = {};
  const condiciones = []; // condiciones que se combinan con "Y"

  // Visitantes y clientes ven solo productos activos. El admin puede pedir también los inactivos.
  if (!(esAdmin && incluirInactivos === "true")) filtro.activo = true;

  if (categoria) filtro.categoria = categoria;

  if (q) {
    // Búsqueda de texto: coincide con nombre, marca o descripción, sin distinguir mayúsculas
    const texto = new RegExp(escaparRegex(q), "i");
    condiciones.push({ $or: [{ nombre: texto }, { marca: texto }, { descripcion: texto }] });
  }

  if (precioMin !== undefined || precioMax !== undefined) {
    filtro.precio = {};
    if (precioMin !== undefined) filtro.precio.$gte = precioMin;
    if (precioMax !== undefined) filtro.precio.$lte = precioMax;
  }

  // "Apto para tamaño X" = el producto lista ese tamaño O no restringe ningún tamaño (array vacío = apto para todos)
  if (tamano) condiciones.push({ $or: [{ tamanos: tamano }, { tamanos: { $size: 0 } }] });
  if (etapa) condiciones.push({ $or: [{ etapas: etapa }, { etapas: { $size: 0 } }] });

  // "Compatible con mi perro": trae solo lo apto para el perfil indicado (aplica la regla de compatibilidad).
  // Requiere sesión y que el perfil sea del usuario.
  if (compatibleCon) {
    if (!req.usuario) throw new ErrorApp("Necesitás iniciar sesión para filtrar por compatibilidad.", 401);
    const perfil = await obtenerPerfilPropio(compatibleCon, req.usuario);
    condiciones.push(...condicionCompatible(perfil));
  }

  if (condiciones.length > 0) filtro.$and = condiciones;

  // Paginado desde el servidor: se piden solo los productos de la página actual
  const [productos, total] = await Promise.all([
    Producto.find(filtro)
      .sort(ORDENES[orden])
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("categoria", "nombre activa"),
    Producto.countDocuments(filtro),
  ]);

  const totalPaginas = Math.max(1, Math.ceil(total / limit));

  res.json({
    productos,
    paginacion: {
      total,
      pagina: page,
      limite: limit,
      totalPaginas,
      hayAnterior: page > 1,
      haySiguiente: page < totalPaginas,
    },
  });
});

// GET /api/productos/:id  (público)
// Cada visita de un cliente o visitante suma 1 a "vistas" (se usa para ordenar por popularidad y para el reporte).
export const obtenerProducto = asyncHandler(async (req, res) => {
  const esAdmin = req.usuario?.rol === "admin";
  const filtro = { _id: req.params.id, ...(esAdmin ? {} : { activo: true }) };

  const consulta = esAdmin
    ? Producto.findOne(filtro)
    : Producto.findOneAndUpdate(filtro, { $inc: { vistas: 1 } }, { new: true });

  const producto = await consulta.populate("categoria", "nombre activa");
  if (!producto) throw new ErrorApp("El producto no existe.", 404);

  res.json({ producto });
});

// POST /api/productos  (admin)
export const crearProducto = asyncHandler(async (req, res) => {
  await verificarCategoria(req.body.categoria);

  const producto = await Producto.create(req.body);
  await producto.populate("categoria", "nombre activa");

  res.status(201).json({ producto });
});

// PUT /api/productos/:id  (admin)
// También sirve para reponer stock, cambiar precio o reactivar un producto (activo: true).
export const editarProducto = asyncHandler(async (req, res) => {
  if (req.body.categoria) await verificarCategoria(req.body.categoria);

  const producto = await Producto.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate("categoria", "nombre activa");
  if (!producto) throw new ErrorApp("El producto no existe.", 404);

  res.json({ producto });
});

// DELETE /api/productos/:id  (admin)
// No borra: lo desactiva (activo: false). Los pedidos viejos que lo incluyen siguen siendo válidos.
export const desactivarProducto = asyncHandler(async (req, res) => {
  const producto = await Producto.findByIdAndUpdate(req.params.id, { activo: false }, { new: true });
  if (!producto) throw new ErrorApp("El producto no existe.", 404);

  res.json({ mensaje: "Producto desactivado.", producto });
});
