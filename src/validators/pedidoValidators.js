import { z } from "zod";
import { ESTADOS, METODOS_PAGO, TIPOS_ENTREGA } from "../models/Pedido.js";

const idMongo = z.string().regex(/^[0-9a-fA-F]{24}$/, "El identificador no es válido");

// Del carrito solo llegan ids y cantidades. El precio NO se acepta: lo toma el servidor de la base.
const itemSchema = z.object({
  productoId: idMongo,
  perfilId: idMongo,
  cantidad: z
    .number({ required_error: "La cantidad es obligatoria", invalid_type_error: "La cantidad debe ser un número" })
    .int("La cantidad debe ser un número entero")
    .min(1, "La cantidad mínima es 1")
    .max(99, "La cantidad máxima es 99"),
});

export const crearPedidoSchema = z
  .object({
    items: z
      .array(itemSchema, { required_error: "El pedido necesita productos" })
      .min(1, "El pedido necesita al menos un producto")
      .max(20, "Un pedido puede tener hasta 20 productos"),
    // "envio" (por defecto) o "retiro" en el local
    tipoEntrega: z
      .enum(TIPOS_ENTREGA, { errorMap: () => ({ message: `La entrega debe ser: ${TIPOS_ENTREGA.join(", ")}` }) })
      .default("envio"),
    // Solo es obligatoria si la entrega es con envío (ver el refine de abajo)
    direccionEnvio: z.string().trim().max(150, "La dirección puede tener hasta 150 caracteres").optional(),
    metodoPago: z.enum(METODOS_PAGO, {
      errorMap: () => ({ message: `El método de pago es obligatorio y debe ser: ${METODOS_PAGO.join(", ")}` }),
    }),
    // Solo para la simulación de tarjeta: últimos 4 dígitos
    ultimosDigitos: z.string().regex(/^\d{4}$/, "Enviá solo los últimos 4 dígitos de la tarjeta").optional(),
  })
  .refine((datos) => datos.tipoEntrega !== "envio" || (datos.direccionEnvio && datos.direccionEnvio.length >= 5), {
    message: "La dirección de envío es obligatoria (mínimo 5 caracteres)",
    path: ["direccionEnvio"],
  })
  .refine((datos) => datos.metodoPago !== "tarjeta" || datos.ultimosDigitos, {
    message: "Para pagar con tarjeta enviá los últimos 4 dígitos (es una simulación)",
    path: ["ultimosDigitos"],
  });

export const cambiarEstadoSchema = z.object({
  estado: z.enum(ESTADOS, { errorMap: () => ({ message: `El estado debe ser: ${ESTADOS.join(", ")}` }) }),
});

export const confirmarPagoSchema = z.object({
  estadoPago: z.enum(["pagado"], { errorMap: () => ({ message: 'Solo se puede marcar como "pagado"' }) }),
});

// Filtros de GET /api/pedidos (admin)
export const filtrosPedidoSchema = z.object({
  estado: z.enum(ESTADOS, { errorMap: () => ({ message: `estado inválido. Opciones: ${ESTADOS.join(", ")}` }) }).optional(),
  page: z.coerce.number().int("page debe ser entero").min(1, "page debe ser 1 o más").default(1),
  limit: z.coerce.number().int("limit debe ser entero").min(1, "limit debe ser 1 o más").max(50, "limit puede ser hasta 50").default(20),
});