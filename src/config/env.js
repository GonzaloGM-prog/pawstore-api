// Lee las variables de entorno (.env) en un solo lugar.
// Si falta algo importante, el servidor no arranca y avisa claramente por qué.
import "dotenv/config";

const requeridas = ["MONGODB_URI", "JWT_SECRET"];
const faltan = requeridas.filter((nombre) => !process.env[nombre]);

if (faltan.length > 0) {
  console.error(
    `Faltan variables de entorno: ${faltan.join(", ")}.\n` +
      "Copiá .env.example como .env y completalo."
  );
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 16) {
  console.error("JWT_SECRET es demasiado corta: usá al menos 16 caracteres.");
  process.exit(1);
}

export const env = {
  PORT: Number(process.env.PORT) || 4000,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  // Puede haber varios orígenes separados por coma
  CORS_ORIGIN: (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origen) => origen.trim()),
  NODE_ENV: process.env.NODE_ENV || "development",
  // Opcional: clave de TheDogAPI (buscador de razas). Sin clave, la app funciona y la raza se escribe a mano.
  DOG_API_KEY: (process.env.DOG_API_KEY || "").trim(),
  // Opcional: DNS alternativo para redes que no resuelven mongodb+srv (ver database.js)
  DNS_SERVERS: (process.env.DNS_SERVERS || "")
    .split(",")
    .map((servidor) => servidor.trim())
    .filter(Boolean),
};
