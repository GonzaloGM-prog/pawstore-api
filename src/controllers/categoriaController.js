import Categoria from "../models/Categoria.js";
import Producto from "../models/Producto.js";
import { ErrorApp } from "../utils/ErrorApp.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Una categoría con productos activos no se puede desactivar: quedarían productos "huérfanos" en el catálogo
async function verificarQueSePuedeDesactivar(categoriaId) {
  const activos = await Producto.countDocuments({ categoria: categoriaId, activo: true });
  if (activos > 0) {
    throw new ErrorApp(
      `No se puede desactivar: la categoría tiene ${activos} producto(s) activo(s). Desactivalos o movelos de categoría primero.`,
      409
    );
  }
}

// GET /api/categorias  (público)
// Visitantes y clientes ven solo las activas. El admin puede pedir todas con ?todas=true.
// Cada categoría trae cantidadProductos (productos activos): sirve para los contadores del panel de filtros.
export const listarCategorias = asyncHandler(async (req, res) => {
  const esAdmin = req.usuario?.rol === "admin";
  const filtro = esAdmin && req.query.todas === "true" ? {} : { activa: true };

  const [categorias, conteos] = await Promise.all([
    Categoria.find(filtro).sort({ nombre: 1 }),
    Producto.aggregate([
      { $match: { activo: true } },
      { $group: { _id: "$categoria", total: { $sum: 1 } } },
    ]),
  ]);

  const totalPorCategoria = new Map(conteos.map((c) => [c._id.toString(), c.total]));
  const resultado = categorias.map((cat) => ({
    ...cat.toJSON(),
    cantidadProductos: totalPorCategoria.get(cat._id.toString()) || 0,
  }));

  res.json({ total: resultado.length, categorias: resultado });
});

// POST /api/categorias  (admin)
export const crearCategoria = asyncHandler(async (req, res) => {
  const categoria = await Categoria.create(req.body);
  res.status(201).json({ categoria });
});

// PUT /api/categorias/:id  (admin)
export const editarCategoria = asyncHandler(async (req, res) => {
  if (req.body.activa === false) await verificarQueSePuedeDesactivar(req.params.id);

  const categoria = await Categoria.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!categoria) throw new ErrorApp("La categoría no existe.", 404);

  res.json({ categoria });
});

// DELETE /api/categorias/:id  (admin)
// No borra: la desactiva (activa: false). Se puede volver a activar con PUT { "activa": true }.
export const desactivarCategoria = asyncHandler(async (req, res) => {
  await verificarQueSePuedeDesactivar(req.params.id);

  const categoria = await Categoria.findByIdAndUpdate(req.params.id, { activa: false }, { new: true });
  if (!categoria) throw new ErrorApp("La categoría no existe.", 404);

  res.json({ mensaje: "Categoría desactivada.", categoria });
});
