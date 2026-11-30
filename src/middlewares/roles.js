import { ErrorApp } from "../utils/ErrorApp.js";

// Se usa DESPUÉS de "proteger". Deja pasar solo a los usuarios con alguno de los roles indicados.
// 401 = no sabemos quién sos (sin sesión). 403 = sabemos quién sos, pero no tenés permiso.
export const permitirRoles =
  (...rolesPermitidos) =>
  (req, res, next) => {
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return next(new ErrorApp("No tenés permiso para realizar esta acción.", 403));
    }
    next();
  };

export const soloAdmin = permitirRoles("admin");
