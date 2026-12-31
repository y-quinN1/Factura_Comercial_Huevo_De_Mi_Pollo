// Redondea a 2 decimales evitando errores como 0.1 + 0.2 = 0.30000000000000004
export function redondear(valor) {
  const numero = Number(valor) || 0;

  return Math.round((numero + Number.EPSILON) * 100) / 100;
}

export function calcularSubtotalLinea(cantidad, precio) {
  return redondear(Number(cantidad) * Number(precio));
}

// Calcula subtotal, descuento (entre 0 y el subtotal) y total de una factura.
export function calcularTotales(detalles, descuento = 0) {
  const subtotal = redondear(
    detalles.reduce(
      (acumulado, detalle) => acumulado + (Number(detalle.subtotal) || 0),
      0
    )
  );

  const descuentoAplicado = Math.min(
    Math.max(redondear(descuento), 0),
    subtotal
  );

  return {
    subtotal,
    descuento: descuentoAplicado,
    total: redondear(subtotal - descuentoAplicado),
  };
}
