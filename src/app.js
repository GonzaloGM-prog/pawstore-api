import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import rutas from "./routes/index.js";
import { noEncontrada, manejarErrores } from "./middlewares/errores.js";

const app = express();

app.disable("x-powered-by"); // no avisar qué tecnología usa el servidor

// CORS: solo los orígenes de CORS_ORIGIN (el frontend) pueden llamar a la API desde un navegador
app.use(cors({ origin: env.CORS_ORIGIN }));

// Convierte el cuerpo JSON de las peticiones en req.body
app.use(express.json({ limit: "1mb" }));

// Ruta de prueba: sirve para comprobar que la API está viva (también en el deploy)
app.get("/api/salud", (req, res) => {
  res.json({ ok: true, servicio: "pawstore-api", hora: new Date().toISOString() });
});

app.use("/api", rutas);

// Estos dos van siempre al final: 404 y manejo central de errores
app.use(noEncontrada);
app.use(manejarErrores);

export default app;
