// Express 4 no atrapa solo los errores de las funciones async.
// Este envoltorio los captura y los manda al middleware de errores con next(error),
// así en los controladores alcanza con "throw new ErrorApp(...)" sin try/catch.
export const asyncHandler = (funcion) => (req, res, next) =>
  Promise.resolve(funcion(req, res, next)).catch(next);
