import mongoose from "mongoose";

// Un registro por cada producto guardado en la lista de un perfil.
// El índice único del par (perfil, producto) impide guardar el mismo producto dos veces.
const listaDeseoSchema = new mongoose.Schema(
  {
    perfil: { type: mongoose.Schema.Types.ObjectId, ref: "Perfil", required: true },
    producto: { type: mongoose.Schema.Types.ObjectId, ref: "Producto", required: true },
  },
  { timestamps: true }
);

listaDeseoSchema.index({ perfil: 1, producto: 1 }, { unique: true });

export default mongoose.model("ListaDeseo", listaDeseoSchema);
