// Convierte 1 en "0001". Si no hay número devuelve "----".
export function formatearNumeroFactura(numero) {
  if (numero === null || numero === undefined || numero === "") {
    return "----";
  }

  return String(numero).trim().padStart(4, "0");
}

// Convierte "0001" en 1. Devuelve null si no es un número válido.
export function numeroFacturaANumero(numero) {
  const entero = Number.parseInt(String(numero ?? ""), 10);

  return Number.isFinite(entero) ? entero : null;
}
