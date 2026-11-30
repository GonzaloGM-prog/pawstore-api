// Error propio de la aplicación: lleva un código HTTP (status) y, si hace falta,
// una lista de errores por campo. El middleware de errores lo convierte en respuesta.
export class ErrorApp extends Error {
  constructor(mensaje, status = 500, errores) {
    super(mensaje);
    this.status = status;
    this.errores = errores;
  }
}
