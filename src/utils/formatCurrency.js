const formateador = new Intl.NumberFormat("es-NI", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// Devuelve el valor con 2 decimales, por ejemplo: 1,250.00
export function formatoMoneda(valor) {
  const numero = Number(valor);

  return formateador.format(Number.isFinite(numero) ? numero : 0);
}

// Devuelve el valor con el símbolo de córdobas, por ejemplo: C$ 1,250.00
export function formatoCordobas(valor) {
  return `C$ ${formatoMoneda(valor)}`;
}
