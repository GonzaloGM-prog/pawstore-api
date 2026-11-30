// LA REGLA DE COMPATIBILIDAD: vive en este único archivo.
// Un producto sirve para un perro si:
//   - el tamaño del perro está en tamanos[] del producto (o tamanos[] está vacío = apto para todos), Y
//   - la etapa del perro está en etapas[] del producto (o etapas[] está vacío = apto para todos).
// Se usa en tres lugares: lista de deseos, filtro "compatibleCon" del catálogo y (Parte 4) pedidos.

// Devuelve { compatible, motivo }. Si no es compatible, "motivo" explica por qué (se muestra al usuario).
export function esCompatible(perfil, producto) {
  const tamanos = producto.tamanos || [];
  const etapas = producto.etapas || [];

  if (tamanos.length > 0 && !tamanos.includes(perfil.tamano)) {
    return {
      compatible: false,
      motivo: `"${producto.nombre}" no es apto para perros de tamaño ${perfil.tamano} (sirve para: ${tamanos.join(", ")}).`,
    };
  }

  if (etapas.length > 0 && !etapas.includes(perfil.etapa)) {
    return {
      compatible: false,
      motivo: `"${producto.nombre}" no es apto para la etapa ${perfil.etapa} (sirve para: ${etapas.join(", ")}).`,
    };
  }

  return { compatible: true, motivo: "" };
}

// La MISMA regla, escrita como condición de Mongo, para que la base filtre el catálogo
// (GET /productos?compatibleCon=<perfilId>). Si se cambia la regla de arriba, se cambia también esta.
export const condicionCompatible = (perfil) => [
  { $or: [{ tamanos: perfil.tamano }, { tamanos: { $size: 0 } }] },
  { $or: [{ etapas: perfil.etapa }, { etapas: { $size: 0 } }] },
];
