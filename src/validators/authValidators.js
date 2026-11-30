import { z } from "zod";

const email = z
  .string({ required_error: "El email es obligatorio" })
  .trim()
  .toLowerCase()
  .email("El email no tiene un formato válido");

export const registroSchema = z.object({
  nombre: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(60, "El nombre puede tener hasta 60 caracteres"),
  email,
  password: z
    .string({ required_error: "La contraseña es obligatoria" })
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .max(72, "La contraseña puede tener hasta 72 caracteres")
    .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, "La contraseña debe tener al menos una letra y un número"),
  direccion: z.string().trim().max(150, "La dirección puede tener hasta 150 caracteres").optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string({ required_error: "La contraseña es obligatoria" }).min(1, "La contraseña es obligatoria"),
});
