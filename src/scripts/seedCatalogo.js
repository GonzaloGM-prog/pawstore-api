// Carga un catálogo de ejemplo: 5 categorías y 20 productos (marcas ficticias).
// Uso:  npm run seed:catalogo
// Se puede ejecutar varias veces: si una categoría o un producto ya existe (mismo nombre), se actualiza y no se duplica.
// Los arrays vacíos en tamanos / etapas significan "apto para todos".
import mongoose from "mongoose";
import "../config/env.js";
import { conectarDB } from "../config/database.js";
import Categoria from "../models/Categoria.js";
import Producto from "../models/Producto.js";

const categorias = [
  { nombre: "Alimento", descripcion: "Alimento seco y húmedo para cada etapa" },
  { nombre: "Juguetes", descripcion: "Para morder, correr y jugar" },
  { nombre: "Paseo", descripcion: "Correas, pecheras y accesorios para salir" },
  { nombre: "Higiene", descripcion: "Cuidado del pelo, la piel y los dientes" },
  { nombre: "Camas", descripcion: "Descanso cómodo para cada tamaño" },
];

// imagen: cada producto tiene su ilustración en el frontend (carpeta public/productos/ de pawstore-web).
// Se guarda solo la ruta (ej: /productos/cepillo-quitapelos.svg) y el navegador la busca en el sitio del frontend.
// Para usar una foto real: poné el archivo en esa carpeta y cambiá la imagen del producto desde el panel de admin.
const foto = (clave) => `/productos/${clave}.svg`;

const productos = [
  // Alimento
  { categoria: "Alimento", nombre: "Alimento Cachorro Raza Pequeña 3 kg", marca: "Huellitas", precio: 18500, stock: 40, tamanos: ["pequeño"], etapas: ["cachorro"], descripcion: "Croquetas pequeñas, fáciles de masticar, con DHA para el desarrollo." },
  { categoria: "Alimento", nombre: "Alimento Cachorro Raza Grande 15 kg", marca: "Huellitas", precio: 62000, stock: 18, tamanos: ["grande"], etapas: ["cachorro"], descripcion: "Fórmula con calcio controlado para huesos de crecimiento lento." },
  { categoria: "Alimento", nombre: "Alimento Adulto Mediano 10 kg", marca: "Can Natural", precio: 41000, stock: 25, tamanos: ["mediano"], etapas: ["adulto"], descripcion: "Pollo y arroz, mantenimiento diario para perros adultos." },
  { categoria: "Alimento", nombre: "Alimento Senior Todos los Tamaños 7 kg", marca: "Can Natural", precio: 38500, stock: 20, tamanos: [], etapas: ["senior"], descripcion: "Menos calorías y apoyo articular para perros mayores." },
  { categoria: "Alimento", nombre: "Snacks de Pollo Deshidratado 200 g", marca: "Pelusa", precio: 6900, stock: 60, tamanos: [], etapas: [], descripcion: "Premios naturales de un solo ingrediente, aptos para todos." },
  // Juguetes
  { categoria: "Juguetes", nombre: "Hueso de Nylon Resistente", marca: "Colmillo", precio: 7400, stock: 35, tamanos: ["mediano", "grande"], etapas: ["adulto", "senior"], descripcion: "Muy duro: no recomendado para cachorros ni para razas pequeñas." },
  { categoria: "Juguetes", nombre: "Mordillo Suave para Dentición", marca: "Colmillo", precio: 4200, stock: 50, tamanos: [], etapas: ["cachorro"], descripcion: "Goma blanda que alivia las encías durante el cambio de dientes." },
  { categoria: "Juguetes", nombre: "Pelota de Caucho con Sonido", marca: "Saltarín", precio: 3100, stock: 80, tamanos: ["pequeño", "mediano"], etapas: [], descripcion: "Liviana y rebotadora, tamaño ideal para perros chicos y medianos." },
  { categoria: "Juguetes", nombre: "Soga Doble Nudo XL", marca: "Saltarín", precio: 5600, stock: 30, tamanos: ["grande"], etapas: ["adulto"], descripcion: "Algodón trenzado para juegos de tirar con perros fuertes." },
  { categoria: "Juguetes", nombre: "Peluche con Chifle", marca: "Pelusa", precio: 3900, stock: 45, tamanos: ["pequeño", "mediano"], etapas: ["cachorro", "adulto"], descripcion: "Peluche resistente con chifle, para compañía y juego." },
  // Paseo
  { categoria: "Paseo", nombre: "Pechera Ajustable Chica", marca: "Rumbo", precio: 9800, stock: 28, tamanos: ["pequeño"], etapas: [], descripcion: "Malla respirable con cierre rápido; evita tirones en el cuello." },
  { categoria: "Paseo", nombre: "Pechera Reforzada Grande", marca: "Rumbo", precio: 16800, stock: 15, tamanos: ["grande"], etapas: ["adulto", "senior"], descripcion: "Costuras reforzadas y manija superior de control." },
  { categoria: "Paseo", nombre: "Correa Retráctil 5 m", marca: "Rumbo", precio: 12500, stock: 22, tamanos: ["pequeño", "mediano"], etapas: ["adulto", "senior"], descripcion: "Freno manual y cinta reflectiva para paseos nocturnos." },
  { categoria: "Paseo", nombre: "Correa de Nylon 1,5 m", marca: "Rumbo", precio: 5200, stock: 70, tamanos: [], etapas: [], descripcion: "Clásica, liviana y apta para cualquier perro." },
  // Higiene
  { categoria: "Higiene", nombre: "Shampoo Hipoalergénico 500 ml", marca: "Pelusa", precio: 8700, stock: 40, tamanos: [], etapas: [], descripcion: "Fórmula suave con avena, para piel sensible." },
  { categoria: "Higiene", nombre: "Cepillo Quitapelos", marca: "Pelusa", precio: 5900, stock: 33, tamanos: [], etapas: [], descripcion: "Cerdas flexibles que sueltan el pelo muerto sin lastimar." },
  { categoria: "Higiene", nombre: "Kit Dental Dedal y Pasta", marca: "Sonrisa Canina", precio: 7300, stock: 26, tamanos: [], etapas: ["adulto", "senior"], descripcion: "Pasta con sabor a pollo y dedal de silicona para limpiar dientes." },
  // Camas
  { categoria: "Camas", nombre: "Cama Ortopédica Grande", marca: "Nido", precio: 54000, stock: 10, tamanos: ["grande"], etapas: ["adulto", "senior"], descripcion: "Espuma viscoelástica que cuida las articulaciones." },
  { categoria: "Camas", nombre: "Colchoneta Lavable Mediana", marca: "Nido", precio: 27500, stock: 17, tamanos: ["mediano"], etapas: [], descripcion: "Funda removible apta lavarropas." },
  { categoria: "Camas", nombre: "Cucha Mullida Chica", marca: "Nido", precio: 19900, stock: 0, tamanos: ["pequeño"], etapas: ["cachorro", "adulto"], descripcion: "Bordes altos para que se acurruque. Sin stock por ahora (sirve para probar el stock en 0)." },
];

try {
  await conectarDB();

  // 1) Categorías: se crean o actualizan por nombre
  const idPorNombre = {};
  for (const datos of categorias) {
    const categoria = await Categoria.findOneAndUpdate(
      { nombre: datos.nombre },
      { ...datos, activa: true },
      { upsert: true, new: true, runValidators: true, collation: { locale: "es", strength: 2 } }
    );
    idPorNombre[datos.nombre] = categoria._id;
  }

  // 2) Productos: se crean o actualizan por nombre
  for (const { categoria, nombre, ...resto } of productos) {
    await Producto.findOneAndUpdate(
      { nombre },
      { nombre, ...resto, imagen: foto(nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-")), categoria: idPorNombre[categoria], activo: true },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  console.log(`Catálogo listo: ${categorias.length} categorías y ${productos.length} productos.`);
} catch (error) {
  console.error("No se pudo cargar el catálogo:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}