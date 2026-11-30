import Usuario from "../models/Usuario.js";
import { verificarToken } from "../utils/token.js";
import { ErrorApp } from "../utils/ErrorApp.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Protege una ruta: exige un token válido en el header "Authorization: Bearer <token>".
// Si todo está bien, deja el usuario en req.usuario para que lo usen los siguientes pasos.
export const proteger = asyncHandler(async (req, res, next) => {
  const cabecera = req.headers.authorization || "";
  const [tipo, token] = cabecera.split(" ");

  if (tipo !== "Bearer" || !token) {
    throw new ErrorApp("Necesitás iniciar sesión.", 401);
  }

  let datos;
  try {
    datos = verificarToken(token);
  } catch {
    throw new ErrorApp("La sesión no es válida o venció. Iniciá sesión de nuevo.", 401);
  }

  // Se busca el usuario en la base: así, si lo borraron o le cambiaron el rol,
  // vale lo que dice la base de datos y no lo que decía el token cuando se emitió.
  const usuario = await Usuario.findById(datos.id);
  if (!usuario) {
    throw new ErrorApp("El usuario de esta sesión ya no existe.", 401);
  }

  req.usuario = usuario;
  next();
});

// Versión "suave" de proteger para rutas PÚBLICAS que se comportan distinto si hay sesión
// (por ejemplo: el admin ve también los productos desactivados).
// Sin token o con token inválido NO da error: simplemente sigue como visitante (req.usuario queda sin definir).
export const autenticacionOpcional = asyncHandler(async (req, res, next) => {
  const cabecera = req.headers.authorization || "";
  const [tipo, token] = cabecera.split(" ");

  if (tipo === "Bearer" && token) {
    try {
      const datos = verificarToken(token);
      const usuario = await Usuario.findById(datos.id);
      if (usuario) req.usuario = usuario;
    } catch {
      // token inválido: se trata como visitante
    }
  }
  next();
});
