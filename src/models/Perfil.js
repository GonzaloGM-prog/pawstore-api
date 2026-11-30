import mongoose from "mongoose";
import { TAMANOS, ETAPAS } from "./Producto.js";

// Un perfil es un perro. Un usuario puede tener varios.
// El tamaño y la etapa son los datos que usa la regla de compatibilidad.
const perfilSchema = new mongoose.Schema(
  {
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true, // dueño del perfil
    },
    nombre: {
      type: String,
      required: [true, "El nombre del perro es obligatorio"],
      trim: true,
      minlength: [2, "El nombre debe tener al menos 2 caracteres"],
      maxlength: [40, "El nombre puede tener hasta 40 caracteres"],
    },
    raza: {
      type: String,
      trim: true,
      maxlength: [60, "La raza puede tener hasta 60 caracteres"],
      default: "Mestizo",
    },
    tamano: {
      type: String,
      enum: { values: TAMANOS, message: `El tamaño debe ser: ${TAMANOS.join(", ")}` },
      required: [true, "El tamaño es obligatorio"],
    },
    etapa: {
      type: String,
      enum: { values: ETAPAS, message: `La etapa debe ser: ${ETAPAS.join(", ")}` },
      required: [true, "La etapa es obligatoria"],
    },
    peso: {
      type: Number,
      min: [0.1, "El peso debe ser mayor a 0"],
      max: [150, "El peso máximo es 150 kg"],
    },
    foto: { type: String, trim: true, default: "" },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

perfilSchema.index({ usuario: 1 });

export default mongoose.model("Perfil", perfilSchema);
