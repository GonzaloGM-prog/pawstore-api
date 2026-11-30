import { z } from "zod";

export const buscarRazaSchema = z.object({
  q: z
    .string({ required_error: "Escribí al menos 2 letras para buscar" })
    .trim()
    .min(2, "Escribí al menos 2 letras para buscar")
    .max(40, "La búsqueda puede tener hasta 40 caracteres"),
});
