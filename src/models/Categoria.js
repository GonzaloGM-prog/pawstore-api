import mongoose from "mongoose";

// Una categoría agrupa productos por tipo (alimento, juguetes, paseo, higiene, camas).
// No se borra: se desactiva (activa: false) para no romper productos ni pedidos viejos.
const categoriaSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre de la categoría es obligatorio"],
      trim: true,
      minlength: [2, "El nombre debe tener al menos 2 caracteres"],
      maxlength: [40, "El nombre puede tener hasta 40 caracteres"],
    },
    descripcion: {
      type: String,
      trim: true,
      maxlength: [200, "La descripción puede tener hasta 200 caracteres"],
      default: "",
    },
    activa: { type: Boolean, default: true },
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

// Índice único que NO distingue mayúsculas de minúsculas ("Juguetes" y "juguetes" son lo mismo)
categoriaSchema.index({ nombre: 1 }, { unique: true, collation: { locale: "es", strength: 2 } });

export default mongoose.model("Categoria", categoriaSchema);
