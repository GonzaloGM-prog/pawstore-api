import Usuario from "../models/Usuario.js";
import { firmarToken } from "../utils/token.js";
import { ErrorApp } from "../utils/ErrorApp.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// POST /api/auth/registro
// Crea una cuenta de cliente. El rol NO se toma del cuerpo de la petición: siempre es "cliente".
// (El único modo de tener un admin es el script "npm run seed:admin".)
export const registro = asyncHandler(async (req, res) => {
  const { nombre, email, password, direccion } = req.body;

  const existe = await Usuario.findOne({ email });
  if (existe) {
    throw new ErrorApp("Ya existe una cuenta con ese email.", 409);
  }

  const usuario = await Usuario.create({ nombre, email, password, direccion });
  const token = firmarToken(usuario);

  res.status(201).json({ token, usuario });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // La contraseña no se devuelve por defecto, por eso se pide explícitamente con +password
  const usuario = await Usuario.findOne({ email }).select("+password");

  // Mismo mensaje si falla el email o la contraseña: no se le dice a un atacante cuál de los dos falló
  if (!usuario || !(await usuario.compararPassword(password))) {
    throw new ErrorApp("Email o contraseña incorrectos.", 401);
  }

  const token = firmarToken(usuario);
  res.json({ token, usuario });
});

// GET /api/auth/me  (requiere token)
// El frontend lo usa para saber quién es el usuario de la sesión guardada.
export const me = (req, res) => {
  res.json({ usuario: req.usuario });
};
