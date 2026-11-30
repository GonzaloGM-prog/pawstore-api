import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env.js";

// Conecta con MongoDB Atlas. Si no puede conectarse en 10 segundos, lanza un error.
export async function conectarDB() {
  // Solo si la red no resuelve las direcciones "mongodb+srv" (error querySrv ECONNREFUSED):
  // se puede forzar otro DNS con DNS_SERVERS=8.8.8.8,1.1.1.1 en el .env. Si no está, no se usa.
  if (env.DNS_SERVERS.length > 0) {
    dns.setServers(env.DNS_SERVERS);
  }

  mongoose.connection.on("error", (error) => {
    console.error("Error de MongoDB:", error.message);
  });

  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  // Solo se muestra el nombre de la base y el servidor, nunca la contraseña
  console.log(
    `MongoDB conectado: base "${mongoose.connection.name}" en ${mongoose.connection.host}`
  );
}
