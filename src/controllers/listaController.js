import ListaDeseo from "../models/ListaDeseo.js";
import Producto from "../models/Producto.js";
import { ErrorApp } from "../utils/ErrorApp.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { obtenerPerfilPropio } from "../utils/perfiles.js";
import { esCompatible } from "../utils/compatibilidad.js";

// GET /api/perfiles/:id/lista  (token, solo el dueño)
// Cada producto trae "compatible" y "motivo", calculados en el momento con la regla.
// Así, si el perro cambia de etapa, la lista avisa qué productos dejaron de servirle.
export const verLista = asyncHandler(async (req, res) => {
  const perfil = await obtenerPerfilPropio(req.params.id, req.usuario);

  const registros = await ListaDeseo.find({ perfil: perfil._id })
    .sort({ createdAt: -1 })
    .populate({ path: "producto", populate: { path: "categoria", select: "nombre" } });

  const lista = registros
    .filter((registro) => registro.producto) // por si un producto ya no existiera
    .map((registro) => {
      const { compatible, motivo } = esCompatible(perfil, registro.producto);
      return { _id: registro._id, agregadoEl: registro.createdAt, producto: registro.producto, compatible, motivo };
    });

  res.json({ perfil: { _id: perfil._id, nombre: perfil.nombre }, total: lista.length, lista });
});

// POST /api/perfiles/:id/lista  (token, solo el dueño)   cuerpo: { productoId }
// ACÁ SE APLICA LA REGLA: si el producto no es compatible con ese perro, se rechaza con 400 y el motivo.
export const agregarALista = asyncHandler(async (req, res) => {
  const perfil = await obtenerPerfilPropio(req.params.id, req.usuario);

  const producto = await Producto.findById(req.body.productoId);
  if (!producto || !producto.activo) {
    throw new ErrorApp("El producto no existe o no está disponible.", 404);
  }

  const { compatible, motivo } = esCompatible(perfil, producto);
  if (!compatible) throw new ErrorApp(motivo, 400);

  const yaEsta = await ListaDeseo.findOne({ perfil: perfil._id, producto: producto._id });
  if (yaEsta) throw new ErrorApp(`Ese producto ya está en la lista de ${perfil.nombre}.`, 409);

  const item = await ListaDeseo.create({ perfil: perfil._id, producto: producto._id });
  res.status(201).json({ mensaje: `Agregado a la lista de ${perfil.nombre}.`, item });
});

// DELETE /api/perfiles/:id/lista/:productoId  (token, solo el dueño)
export const quitarDeLista = asyncHandler(async (req, res) => {
  const perfil = await obtenerPerfilPropio(req.params.id, req.usuario);

  const borrado = await ListaDeseo.findOneAndDelete({ perfil: perfil._id, producto: req.params.productoId });
  if (!borrado) throw new ErrorApp("Ese producto no está en la lista.", 404);

  res.json({ mensaje: "Producto quitado de la lista." });
});
