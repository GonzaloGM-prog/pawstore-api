import { z } from "zod";
import { TAMANOS, ETAPAS } from "../models/Producto.js";

const idMongo = z.string().regex(/^[0-9a-fA-F]{24}$/, "El identificador no es válido");

const base = z.object({
  nombre: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(40, "El nombre puede tener hasta 40 caracteres"),
  raza: z.string().trim().max(60, "La raza puede tener hasta 60 caracteres").optional(),
  // El mismo mensaje sirve si falta el dato o si el valor no es válido
  tamano: z.enum(TAMANOS, { errorMap: () => ({ message: `El tamaño es obligatorio y debe ser: ${TAMANOS.join(", ")}` }) }),
  etapa: z.enum(ETAPAS, { errorMap: () => ({ message: `La etapa es obligatoria y debe ser: ${ETAPAS.join(", ")}` }) }),
  peso: z
    .number({ invalid_type_error: "El peso debe ser un número" })
    .min(0.1, "El peso debe ser mayor a 0")
    .max(150, "El peso máximo es 150 kg")
    .optional(),
  foto: z.union([z.string().trim().url("La foto debe ser una URL válida").max(500), z.literal("")]).optional(),
});

export const crearPerfilSchema = base;

export const editarPerfilPerroSchema = base
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, { message: "Enviá al menos un dato para modificar." });

export const agregarAListaSchema = z.object({
  productoId: idMongo,
});
