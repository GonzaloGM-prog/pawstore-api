import mongoose from "mongoose";

// Valores permitidos. Se exportan para reutilizarlos en los validadores (y en la Parte 3, en Perfil).
export const TAMANOS = ["pequeño", "mediano", "grande"];
export const ETAPAS = ["cachorro", "adulto", "senior"];

const productoSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre del producto es obligatorio"],
      trim: true,
      minlength: [2, "El nombre debe tener al menos 2 caracteres"],
      maxlength: [120, "El nombre puede tener hasta 120 caracteres"],
    },
    descripcion: {
      type: String,
      trim: true,
      maxlength: [1000, "La descripción puede tener hasta 1000 caracteres"],
      default: "",
    },
    marca: {
      type: String,
      trim: true,
      maxlength: [60, "La marca puede tener hasta 60 caracteres"],
      default: "",
    },
    precio: {
      type: Number,
      required: [true, "El precio es obligatorio"],
      min: [0, "El precio no puede ser negativo"],
    },
    stock: {
      type: Number,
      min: [0, "El stock no puede ser negativo"],
      default: 0,
      validate: { validator: Number.isInteger, message: "El stock debe ser un número entero" },
    },
    imagen: { type: String, trim: true, default: "" },
    // Para qué perros sirve el producto. Un array VACÍO significa "apto para todos".
    tamanos: { type: [{ type: String, enum: TAMANOS }], default: [] },
    etapas: { type: [{ type: String, enum: ETAPAS }], default: [] },
    activo: { type: Boolean, default: true },
    vistas: { type: Number, default: 0 }, // se suma cada vez que alguien abre el detalle (sirve para "popularidad")
    categoria: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Categoria",
      required: [true, "La categoría es obligatoria"],
    },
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

// Índice para acelerar el listado más común: productos activos de una categoría ordenados por precio
productoSchema.index({ activo: 1, categoria: 1, precio: 1 });

export default mongoose.model("Producto", productoSchema);
