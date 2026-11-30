// Si el usuario busca "(hueso" o "a.b", esos símbolos tienen significado especial en una expresión regular.
// Esta función los "escapa" para que se busquen como texto común y la búsqueda no falle ni se pueda abusar.
export const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
