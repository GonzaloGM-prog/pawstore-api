import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

// El token guarda solo el id y el rol. Se firma con JWT_SECRET: si alguien lo modifica,
// la firma deja de coincidir y la verificación falla.
export const firmarToken = (usuario) =>
  jwt.sign({ id: usuario._id.toString(), rol: usuario.rol }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

// Lanza un error si el token es falso, está alterado o venció
export const verificarToken = (token) => jwt.verify(token, env.JWT_SECRET);
