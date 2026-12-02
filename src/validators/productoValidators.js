import { z } from "zod";
import { TAMANOS, ETAPAS } from "../models/Producto.js";

const idMongo = z.string().regex(/^[0-9a-fA-F]{24}$/, "El identificador no es válido");

// Quita repetidos: ["cachorro", "cachorro"] -> ["cachorro"]
const sinRepetidos = (lista) => [...new Set(lista)];

const base = z.object({
  nombre: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(120, "El nombre puede tener hasta 120 caracteres"),
  descripcion: z.string().trim().max(1000, "La descripción puede tener hasta 1000 caracteres").optional(),
  marca: z.string().trim().max(60, "La marca puede tener hasta 60 caracteres").optional(),
  precio: z
    .number({ required_error: "El precio es obligatorio", invalid_type_error: "El precio debe ser un número" })
    .min(0, "El precio no puede ser negativo")
    .max(100000000, "El precio es demasiado alto"),
  stock: z
    .number({ invalid_type_error: "El stock debe ser un número" })
    .int("El stock debe ser un número entero")
    .min(0, "El stock no puede ser negativo")
    .max(1000000, "El stock es demasiado alto")
    .optional(),
  imagen: z
    .union([
      z.string().trim().url("La imagen debe ser una URL válida (o una ruta que empiece con /)").max(500),
      z.string().trim().regex(/^\/[\w\-./]+$/, "La ruta de la imagen no es válida").max(200), // ruta del frontend: /productos/archivo.jpg
      z.literal(""),
    ])
    .optional(),
  tamanos: z.array(z.enum(TAMANOS, { errorMap: () => ({ message: `Tamaño inválido. Opciones: ${TAMANOS.join(", ")}` }) })).transform(sinRepetidos).optional(),
  etapas: z.array(z.enum(ETAPAS, { errorMap: () => ({ message: `Etapa inválida. Opciones: ${ETAPAS.join(", ")}` }) })).transform(sinRepetidos).optional(),
  activo: z.boolean({ invalid_type_error: "activo debe ser true o false" }).optional(),
  categoria: idMongo,
});

export const crearProductoSchema = base;

export const editarProductoSchema = base
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, { message: "Enviá al menos un dato para modificar." });

// Filtros de GET /api/productos (vienen en la URL, o sea como texto, por eso "coerce" los convierte a número)
export const filtrosProductoSchema = z
  .object({
    q: z.string().trim().max(60).optional(),
    categoria: idMongo.optional(),
    precioMin: z.coerce.number().min(0, "precioMin no puede ser negativo").optional(),
    precioMax: z.coerce.number().min(0, "precioMax no puede ser negativo").optional(),
    tamano: z.enum(TAMANOS, { errorMap: () => ({ message: `tamano inválido. Opciones: ${TAMANOS.join(", ")}` }) }).optional(),
    etapa: z.enum(ETAPAS, { errorMap: () => ({ message: `etapa inválida. Opciones: ${ETAPAS.join(", ")}` }) }).optional(),
    orden: z
      .enum(["novedad", "precio_asc", "precio_desc", "popularidad", "nombre"], {
        errorMap: () => ({ message: "orden inválido. Opciones: novedad, precio_asc, precio_desc, popularidad, nombre" }),
      })
      .default("novedad"),
    page: z.coerce.number().int("page debe ser entero").min(1, "page debe ser 1 o más").default(1),
    limit: z.coerce.number().int("limit debe ser entero").min(1, "limit debe ser 1 o más").max(50, "limit puede ser hasta 50").default(12),
    compatibleCon: idMongo.optional(), // id de un perfil: devuelve solo lo apto para ese perro
    incluirInactivos: z.enum(["true", "false"]).optional(), // solo lo respeta el admin
  })
  .refine((f) => f.precioMin === undefined || f.precioMax === undefined || f.precioMin <= f.precioMax, {
    message: "precioMin no puede ser mayor que precioMax",
    path: ["precioMin"],
  });