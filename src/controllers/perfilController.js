import Perfil from "../models/Perfil.js";
import ListaDeseo from "../models/ListaDeseo.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { obtenerPerfilPropio } from "../utils/perfiles.js";

// GET /api/perfiles  (token): los perros del usuario de la sesión
export const listarMisPerfiles = asyncHandler(async (req, res) => {
  const perfiles = await Perfil.find({ usuario: req.usuario._id }).sort({ createdAt: 1 });
  res.json({ total: perfiles.length, perfiles });
});

// POST /api/perfiles  (token)
// El dueño sale del token, no del cuerpo: nadie puede crear un perro a nombre de otra persona.
export const crearPerfil = asyncHandler(async (req, res) => {
  const perfil = await Perfil.create({ ...req.body, usuario: req.usuario._id });
  res.status(201).json({ perfil });
});

// GET /api/perfiles/:id  (token, solo el dueño)
export const obtenerPerfil = asyncHandler(async (req, res) => {
  const perfil = await obtenerPerfilPropio(req.params.id, req.usuario);
  res.json({ perfil });
});

// PUT /api/perfiles/:id  (token, solo el dueño)
export const editarPerfil = asyncHandler(async (req, res) => {
  const perfil = await obtenerPerfilPropio(req.params.id, req.usuario);
  perfil.set(req.body);
  await perfil.save(); // al guardar se aplican las validaciones del modelo
  res.json({ perfil });
});

// DELETE /api/perfiles/:id  (token, solo el dueño)
// Acá sí se borra de verdad (no hay pedidos que dependan de un perfil), y se borra también su lista de deseos.
export const eliminarPerfil = asyncHandler(async (req, res) => {
  const perfil = await obtenerPerfilPropio(req.params.id, req.usuario);
  await ListaDeseo.deleteMany({ perfil: perfil._id });
  await perfil.deleteOne();
  res.json({ mensaje: "Perfil eliminado." });
});
