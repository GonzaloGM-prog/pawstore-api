// Crea el primer administrador usando los datos ADMIN_* del archivo .env
// Uso:  npm run seed:admin
// El registro público siempre crea clientes, por eso el admin se crea desde acá.
import mongoose from "mongoose";
import "../config/env.js";
import { conectarDB } from "../config/database.js";
import Usuario from "../models/Usuario.js";

const nombre = process.env.ADMIN_NOMBRE || "Administrador";
const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";

if (!email || !password) {
  console.error("Completá ADMIN_EMAIL y ADMIN_PASSWORD en el archivo .env antes de ejecutar este script.");
  process.exit(1);
}

try {
  await conectarDB();

  const existente = await Usuario.findOne({ email });
  if (existente) {
    console.log(`Ya existe un usuario con ${email} (rol: ${existente.rol}). No se modificó nada.`);
  } else {
    await Usuario.create({ nombre, email, password, rol: "admin" });
    console.log(`Administrador creado: ${email}`);
  }
} catch (error) {
  console.error("No se pudo crear el administrador:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
