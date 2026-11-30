import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const usuarioSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      minlength: [2, "El nombre debe tener al menos 2 caracteres"],
      maxlength: [60, "El nombre puede tener hasta 60 caracteres"],
    },
    email: {
      type: String,
      required: [true, "El email es obligatorio"],
      unique: true, // crea un índice único: no puede haber dos usuarios con el mismo email
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "La contraseña es obligatoria"],
      minlength: [8, "La contraseña debe tener al menos 8 caracteres"],
      select: false, // las consultas NO devuelven la contraseña salvo que se pida con .select("+password")
    },
    rol: {
      type: String,
      enum: ["admin", "cliente"],
      default: "cliente",
    },
    direccion: {
      type: String,
      trim: true,
      maxlength: [150, "La dirección puede tener hasta 150 caracteres"],
      default: "",
    },
  },
  {
    timestamps: true, // agrega createdAt y updatedAt automáticamente
    toJSON: {
      // Al convertir el usuario a JSON se quitan la contraseña y el campo interno __v
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Antes de guardar: si la contraseña es nueva o cambió, se guarda con hash (nunca en texto plano).
// La validación de largo corre antes que este paso, sobre la contraseña original.
usuarioSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compara la contraseña escrita en el login con el hash guardado
usuarioSchema.methods.compararPassword = function (passwordPlano) {
  return bcrypt.compare(passwordPlano, this.password);
};

export default mongoose.model("Usuario", usuarioSchema);
