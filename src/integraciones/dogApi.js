// Todo lo que tiene que ver con TheDogAPI (API externa de razas) vive en este archivo.
// El navegador nunca habla con TheDogAPI: le pregunta a NUESTRO backend, y el backend usa la clave secreta.
import { env } from "../config/env.js";
import { ErrorApp } from "../utils/ErrorApp.js";

const URL_BASE = "https://api.thedogapi.com/v1";

// Según el peso promedio informado por la API, se sugiere un tamaño (el usuario puede cambiarlo).
export function sugerirTamano(pesoPromedioKg) {
  if (!Number.isFinite(pesoPromedioKg)) return null;
  if (pesoPromedioKg < 10) return "pequeño";
  if (pesoPromedioKg <= 25) return "mediano";
  return "grande";
}

// Convierte la respuesta de la API (en inglés, con formatos propios) en lo que necesita nuestro frontend.
export function formatearRaza(raza) {
  // weight.metric viene como texto: "6 - 13" (kilos)
  const numeros = String(raza.weight?.metric || "")
    .split("-")
    .map((parte) => parseFloat(parte))
    .filter((numero) => Number.isFinite(numero));

  const pesoMinKg = numeros.length > 0 ? numeros[0] : null;
  const pesoMaxKg = numeros.length > 0 ? numeros.at(-1) : null;
  const promedio = numeros.length > 0 ? (pesoMinKg + pesoMaxKg) / 2 : NaN;

  return {
    id: raza.id,
    nombre: raza.name,
    grupo: raza.breed_group || "",
    pesoMinKg,
    pesoMaxKg,
    vidaUtil: raza.life_span || "",
    temperamento: raza.temperament || "",
    imagen: raza.image?.url || (raza.reference_image_id ? `https://cdn2.thedogapi.com/images/${raza.reference_image_id}.jpg` : ""),
    sugerenciaTamano: sugerirTamano(promedio),
  };
}

// Hace la consulta a TheDogAPI. Si algo falla, responde con un error claro (el resto de la app sigue funcionando).
async function pedirADogApi(ruta) {
  if (!env.DOG_API_KEY) {
    throw new ErrorApp("El buscador de razas no está configurado. Podés escribir la raza a mano.", 503);
  }

  let respuesta;
  try {
    respuesta = await fetch(`${URL_BASE}${ruta}`, {
      headers: { "x-api-key": env.DOG_API_KEY },
      signal: AbortSignal.timeout(6000), // si tarda más de 6 segundos, se corta
    });
  } catch {
    throw new ErrorApp("No se pudo conectar con el servicio de razas. Probá de nuevo en un momento.", 502);
  }

  if (respuesta.status === 404) throw new ErrorApp("Raza no encontrada.", 404);
  if (!respuesta.ok) throw new ErrorApp("El servicio de razas respondió con un error. Probá más tarde.", 502);

  return respuesta.json();
}

export async function buscarRazasPorNombre(texto) {
  const datos = await pedirADogApi(`/breeds/search?q=${encodeURIComponent(texto)}`);
  return Array.isArray(datos) ? datos.slice(0, 10).map(formatearRaza) : [];
}

export async function obtenerRazaPorId(id) {
  const dato = await pedirADogApi(`/breeds/${encodeURIComponent(id)}`);
  if (!dato?.name) throw new ErrorApp("Raza no encontrada.", 404);
  return formatearRaza(dato);
}
