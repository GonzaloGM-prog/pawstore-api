import { z } from "zod";

// Un cliente puede cambiar su nombre y su dirección. No puede cambiar su rol ni su email desde acá.
export const editarPerfilSchema = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(2, "El nombre debe tener al menos 2 caracteres")
      .max(60, "El nombre puede tener hasta 60 caracteres")
      .optional(),
    direccion: z.string().trim().max(150, "La dirección puede tener hasta 150 caracteres").optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: "Enviá al menos un dato para modificar.",
  });
