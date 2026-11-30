import Perfil from "../models/Perfil.js";
import { ErrorApp } from "./ErrorApp.js";

// Busca un perfil y comprueba que sea del usuario de la sesión.
//   - No existe: 404.
//   - Existe pero es de otra persona: 403.
// Así nadie puede ver ni tocar los perros de otro usuario aunque conozca el id.
export async function obtenerPerfilPropio(perfilId, usuario) {
  const perfil = await Perfil.findById(perfilId);
  if (!perfil) throw new ErrorApp("El perfil no existe.", 404);
  if (!perfil.usuario.equals(usuario._id)) throw new ErrorApp("Ese perfil no te pertenece.", 403);
  return perfil;
}
