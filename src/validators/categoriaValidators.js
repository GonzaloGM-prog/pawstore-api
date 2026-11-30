import { z } from "zod";

const base = z.object({
  nombre: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(40, "El nombre puede tener hasta 40 caracteres"),
  descripcion: z.string().trim().max(200, "La descripción puede tener hasta 200 caracteres").optional(),
  activa: z.boolean({ invalid_type_error: "activa debe ser true o false" }).optional(),
});

export const crearCategoriaSchema = base;

// Al editar, todos los campos son opcionales pero tiene que venir al menos uno
export const editarCategoriaSchema = base
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, { message: "Enviá al menos un dato para modificar." });
