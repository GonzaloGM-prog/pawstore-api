import Usuario from "../models/Usuario.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// PUT /api/usuarios/me  (requiere token)
// Un usuario edita SU propia cuenta. El id sale del token, nunca de la URL ni del cuerpo,
// así nadie puede modificar la cuenta de otra persona.
export const editarMiPerfil = asyncHandler(async (req, res) => {
  const usuario = await Usuario.findByIdAndUpdate(req.usuario._id, req.body, {
    new: true, // devuelve el usuario ya modificado
    runValidators: true, // aplica también las validaciones del modelo
  });

  res.json({ usuario });
});

// GET /api/usuarios  (requiere token y rol admin)
export const listarUsuarios = asyncHandler(async (req, res) => {
  const usuarios = await Usuario.find().sort({ createdAt: -1 });
  res.json({ total: usuarios.length, usuarios });
});
