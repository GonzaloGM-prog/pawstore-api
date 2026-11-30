// SIMULACIÓN de pago: no se cobra dinero real ni se guardan datos de tarjetas.
//   - Efectivo y transferencia: el pago queda "pendiente" hasta que el admin lo confirme.
//   - Tarjeta: el cliente envía SOLO los últimos 4 dígitos (nunca el número completo).
//     Si terminan en "0000" se simula un rechazo; con cualquier otro número, se aprueba.
export function simularPago(metodoPago, ultimosDigitos) {
  if (metodoPago === "tarjeta") {
    return { estadoPago: ultimosDigitos === "0000" ? "rechazado" : "pagado" };
  }
  return { estadoPago: "pendiente" };
}
