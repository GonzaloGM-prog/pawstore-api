import { ErrorApp } from "../utils/ErrorApp.js";
import { env } from "../config/env.js";

// Si ninguna ruta coincidió, se crea un error 404
export const noEncontrada = (req, res, next) => {
  next(new ErrorApp(`Ruta no encontrada: ${req.method} ${req.originalUrl}`, 404));
};

// Único lugar donde se arma la respuesta de error. Todas las respuestas de error
// tienen la misma forma: { mensaje, errores? }, así el frontend las puede mostrar siempre igual.
// Express reconoce este middleware porque tiene 4 parámetros.
export const manejarErrores = (err, req, res, next) => {
  let status = err.status || 500;
  let mensaje = err.message;
  let errores = err.errores;

  if (err.name === "ValidationError") {
    // Falló una validación del esquema de Mongoose
    status = 400;
    mensaje = "Hay datos inválidos.";
    errores = Object.values(err.errors).map((e) => ({ campo: e.path, mensaje: e.message }));
  } else if (err.name === "CastError") {
    // Por ejemplo, un id que no tiene formato de ObjectId
    status = 400;
    mensaje = "El identificador no es válido.";
  } else if (err.code === 11000) {
    // Violación de un índice único (por ejemplo, email repetido)
    status = 409;
    const campo = Object.keys(err.keyValue || {})[0] || "dato";
    mensaje = `Ya existe un registro con ese ${campo}.`;
  } else if (err.type === "entity.parse.failed") {
    // El cliente mandó un JSON mal escrito
    status = 400;
    mensaje = "El cuerpo de la petición no es un JSON válido.";
  }

  if (status >= 500) {
    console.error(err);
    // En producción no se muestran detalles internos
    if (env.NODE_ENV === "production") mensaje = "Error interno del servidor.";
  }

  res.status(status).json({ mensaje, ...(errores && { errores }) });
};
