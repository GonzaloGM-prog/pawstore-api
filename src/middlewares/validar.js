import { ErrorApp } from "../utils/ErrorApp.js";

// Valida los datos de la petición con un esquema de Zod.
//   validar(esquema)           -> revisa el cuerpo (req.body)
//   validar(esquema, "query")  -> revisa los filtros de la URL (?q=...&page=...)
// - Si hay errores: responde 400 con la lista de campos inválidos.
// - Si está bien: deja los datos ya limpios (sin campos de más, con números convertidos).
//   En el cuerpo quedan en req.body; los de la URL quedan en req.consulta.
//   Así, si alguien manda un campo de más (por ejemplo "rol": "admin"), se descarta.
export const validar = (esquema, origen = "body") => (req, res, next) => {
  const resultado = esquema.safeParse(req[origen]);

  if (!resultado.success) {
    const errores = resultado.error.issues.map((problema) => ({
      campo: problema.path.join("."),
      mensaje: problema.message,
    }));
    return next(new ErrorApp("Hay datos inválidos.", 400, errores));
  }

  if (origen === "query") {
    req.consulta = resultado.data;
  } else {
    req[origen] = resultado.data;
  }
  next();
};
