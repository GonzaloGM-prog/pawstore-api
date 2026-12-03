import mongoose from "mongoose";

export const ESTADOS = ["pendiente", "preparando", "enviado", "entregado", "cancelado"];
export const METODOS_PAGO = ["efectivo", "transferencia", "tarjeta"];
export const ESTADOS_PAGO = ["pendiente", "pagado"];
export const TIPOS_ENTREGA = ["envio", "retiro"];

// Sucursal de ejemplo para los pedidos con retiro en el local (dato ficticio, como el alias de la transferencia)
export const SUCURSAL_RETIRO = "Local PawStore · Av. Belgrano 123, Catamarca (dirección de ejemplo)";

// A qué estados puede pasar un pedido desde cada estado. "entregado" y "cancelado" son finales.
export const TRANSICIONES = {
  pendiente: ["preparando", "cancelado"],
  preparando: ["enviado", "cancelado"],
  enviado: ["entregado"],
  entregado: [],
  cancelado: [],
};

// Cada ítem guarda una COPIA del nombre y del precio del producto al momento de comprar.
// Así, si después cambia el precio o el nombre, los pedidos viejos no se alteran.
const itemSchema = new mongoose.Schema(
  {
    producto: { type: mongoose.Schema.Types.ObjectId, ref: "Producto", required: true },
    nombre: { type: String, required: true },
    precioUnitario: { type: Number, required: true, min: 0 },
    cantidad: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    perfil: { type: mongoose.Schema.Types.ObjectId, ref: "Perfil", required: true }, // para qué perro se compra
    perfilNombre: { type: String, required: true },
  },
  { _id: false }
);

const pedidoSchema = new mongoose.Schema(
  {
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true },
    items: {
      type: [itemSchema],
      validate: { validator: (items) => items.length > 0, message: "El pedido necesita al menos un producto" },
    },
    total: { type: Number, required: true, min: 0 },
    // Envío a domicilio o retiro en el local. Los pedidos viejos (sin este dato) se toman como "envio".
    tipoEntrega: { type: String, enum: TIPOS_ENTREGA, default: "envio" },
    // La dirección solo es obligatoria si el pedido es con envío
    direccionEnvio: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
      required: [function () { return this.tipoEntrega === "envio"; }, "La dirección de envío es obligatoria"],
    },
    // Si el pedido es con retiro, se guarda dónde retirarlo
    lugarRetiro: { type: String, trim: true, default: "" },
    metodoPago: { type: String, enum: METODOS_PAGO, required: true },
    estadoPago: { type: String, enum: ESTADOS_PAGO, default: "pendiente" },
    estado: { type: String, enum: ESTADOS, default: "pendiente" },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true, // incluye "codigo"
      transform(doc, ret) {
        delete ret.__v;
        delete ret.id;
        return ret;
      },
    },
  }
);

// Código corto para mostrar al cliente (y usar como referencia en una transferencia): PAW-A1B2C3
pedidoSchema.virtual("codigo").get(function () {
  return `PAW-${this._id.toString().slice(-6).toUpperCase()}`;
});

pedidoSchema.index({ usuario: 1, createdAt: -1 });

export default mongoose.model("Pedido", pedidoSchema);