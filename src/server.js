import { env } from "./config/env.js";
import { conectarDB } from "./config/database.js";
import app from "./app.js";

// Primero se conecta a la base y recién después se empieza a escuchar peticiones
async function iniciar() {
  try {
    await conectarDB();
    app.listen(env.PORT, () => {
      console.log(`PawStore API escuchando en http://localhost:${env.PORT}/api`);
    });
  } catch (error) {
    console.error("No se pudo iniciar el servidor:", error.message);
    process.exit(1);
  }
}

iniciar();
