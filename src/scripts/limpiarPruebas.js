// Borra los datos que deja "pnpm probar" (usuarios, perros, pedidos, productos y categorías de prueba).
// Por defecto SOLO MUESTRA lo que borraría. Para borrar de verdad:  pnpm limpiar:pruebas --borrar
//
// Cómo reconoce los datos de prueba (los productos reales no coinciden con nada de esto):
//   - Usuarios: email terminado en @prueba.com (y rol cliente: el admin nunca se toca)
//   - Productos: nombre con una marca de prueba, ej. "Hueso Zz1733178000000"
//   - Categorías: nombre "Categoria Zz1733178000000" (o Yy / Xx)
import mongoose from "mongoose";
import "../config/env.js";
import { conectarDB } from "../config/database.js";
import Usuario from "../models/Usuario.js";
import Perfil from "../models/Perfil.js";
import ListaDeseo from "../models/ListaDeseo.js";
import Pedido from "../models/Pedido.js";
import Producto from "../models/Producto.js";
import Categoria from "../models/Categoria.js";

const borrar = process.argv.includes("--borrar");
const marcaProducto = /(zz|yy|xx)\d{10,}/i;
const marcaCategoria = /^categoria (zz|yy|xx)\d{10,}$/i;

const ids = (lista) => lista.map((doc) => doc._id);

try {
    await conectarDB();

  // 1) Buscar todo lo que es de prueba
    const usuarios = await Usuario.find({ email: /@prueba\.com$/i, rol: "cliente" }).select("_id");
    const perfiles = await Perfil.find({ usuario: { $in: ids(usuarios) } }).select("_id");
    const pedidos = await Pedido.find({ usuario: { $in: ids(usuarios) } }).select("_id");
    const productos = await Producto.find({ nombre: marcaProducto }).select("_id");
    const categorias = await Categoria.find({ nombre: marcaCategoria }).select("_id");

  // 2) Seguridad: si un pedido de un cliente REAL incluye un producto de prueba, no se borra nada
    const pedidosAjenos = await Pedido.countDocuments({
    usuario: { $nin: ids(usuarios) },
    "items.producto": { $in: ids(productos) },
});
    if (pedidosAjenos > 0) {
    console.error(`Hay ${pedidosAjenos} pedido(s) de clientes reales con productos de prueba. No se borró nada.`);
    process.exit(1);
}

console.log("Datos de prueba encontrados:");
console.log(`  Usuarios:   ${usuarios.length}`);
console.log(`  Perros:     ${perfiles.length}`);
console.log(`  Pedidos:    ${pedidos.length}`);
console.log(`  Productos:  ${productos.length}`);
console.log(`  Categorías: ${categorias.length}`);

    if (!borrar) {
    console.log("\nNo se borró nada. Para borrar de verdad:  pnpm limpiar:pruebas --borrar");
} else {
    // 3) Borrar en orden: primero lo que depende de otras cosas
    await Pedido.deleteMany({ _id: { $in: ids(pedidos) } });
    await ListaDeseo.deleteMany({ $or: [{ perfil: { $in: ids(perfiles) } }, { producto: { $in: ids(productos) } }] });
    await Perfil.deleteMany({ _id: { $in: ids(perfiles) } });
    await Usuario.deleteMany({ _id: { $in: ids(usuarios) } });
    await Producto.deleteMany({ _id: { $in: ids(productos) } });
    await Categoria.deleteMany({ _id: { $in: ids(categorias) } });
    console.log("\nListo: los datos de prueba fueron borrados.");
}
} catch (error) {
    console.error("No se pudo limpiar:", error.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}