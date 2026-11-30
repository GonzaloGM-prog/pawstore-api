import { buscarRazasPorNombre, obtenerRazaPorId } from "../integraciones/dogApi.js";
import { ErrorApp } from "../utils/ErrorApp.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// GET /api/razas?q=beagle  (token)
// Busca razas en TheDogAPI. Se usa en el formulario del perfil para sugerir razas.
export const buscarRazas = asyncHandler(async (req, res) => {
  const razas = await buscarRazasPorNombre(req.consulta.q);
  res.json({ total: razas.length, razas });
});

// GET /api/razas/:id  (token)
export const obtenerRaza = asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) throw new ErrorApp("El identificador de la raza no es válido.", 400);
  const raza = await obtenerRazaPorId(req.params.id);
  res.json({ raza });
});
