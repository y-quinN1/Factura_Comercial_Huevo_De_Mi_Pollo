// ==========================================
// ALMACENAMIENTO EN NAVEGADOR (localStorage)
// Se usa cuando la app corre en la web.
// En Android se usa SQLite (database.js).
// ==========================================

const CLIENTES_KEY = "factura_ehdmp_clientes";
const PRODUCTOS_KEY = "factura_ehdmp_productos";
const FACTURAS_KEY = "factura_ehdmp_facturas";
const CONFIG_KEY = "factura_ehdmp_config";
const BORRADOR_KEY = "factura_ehdmp_borrador";

export const clientesIniciales = [
  {
    id: 1,
    nombre: "Consumidor Final",
    direccion: "",
    telefono: "",
    identificacion: "",
    activo: true,
  },
];

// Compartido con SQLite para que ambas plataformas inicien igual.
export const productosIniciales = [
  {
    id: 1,
    nombre: "Blanco mediano",
    descripcion: "",
    precio: 125,
    unidad: "Unidad",
    activo: true,
  },
  {
    id: 2,
    nombre: "Blanco grande",
    descripcion: "",
    precio: 140,
    unidad: "Unidad",
    activo: true,
  },
  {
    id: 3,
    nombre: "Blanco pequeño",
    descripcion: "",
    precio: 105,
    unidad: "Unidad",
    activo: true,
  },
  {
    id: 4,
    nombre: "Blanco extra",
    descripcion: "",
    precio: 165,
    unidad: "Unidad",
    activo: true,
  },
];

export const configuracionInicial = {
  nombreNegocio: "EL HUEVO DE MI POLLO",
  propietario: "",
  direccion: "",
  telefono: "",
  correo: "",
  ruc: "",
  siguienteNumeroFactura: 1,
};

function obtenerDatos(key, datosIniciales) {
  const datos = localStorage.getItem(key);

  if (!datos) {
    localStorage.setItem(key, JSON.stringify(datosIniciales));
    return datosIniciales;
  }

  try {
    return JSON.parse(datos);
  } catch {
    localStorage.setItem(key, JSON.stringify(datosIniciales));
    return datosIniciales;
  }
}

function guardarDatos(key, datos) {
  localStorage.setItem(key, JSON.stringify(datos));
}

// ==============================
// CLIENTES
// ==============================

export function obtenerClientes() {
  return obtenerDatos(CLIENTES_KEY, clientesIniciales);
}

export function guardarClientes(clientes) {
  guardarDatos(CLIENTES_KEY, clientes);
}

// ==============================
// PRODUCTOS
// ==============================

export function obtenerProductos() {
  return obtenerDatos(PRODUCTOS_KEY, productosIniciales);
}

export function guardarProductos(productos) {
  guardarDatos(PRODUCTOS_KEY, productos);
}

// ==============================
// FACTURAS
// ==============================

export function obtenerFacturas() {
  return obtenerDatos(FACTURAS_KEY, []);
}

export function guardarFacturas(facturas) {
  guardarDatos(FACTURAS_KEY, facturas);
}

// ==============================
// CONFIGURACIÓN
// ==============================

export function obtenerConfiguracion() {
  const configuracionGuardada = obtenerDatos(CONFIG_KEY, configuracionInicial);

  // Permite agregar nuevos campos en el futuro
  // sin perder la configuración existente.
  return {
    ...configuracionInicial,
    ...configuracionGuardada,
  };
}

export function guardarConfiguracion(configuracion) {
  guardarDatos(CONFIG_KEY, configuracion);
}

export function obtenerSiguienteNumeroFactura() {
  return obtenerConfiguracion().siguienteNumeroFactura;
}

// Garantiza que el próximo número sea al menos "minimo".
export function asegurarSiguienteNumeroFactura(minimo) {
  const configuracion = obtenerConfiguracion();

  if (Number(configuracion.siguienteNumeroFactura) < minimo) {
    guardarConfiguracion({
      ...configuracion,
      siguienteNumeroFactura: minimo,
    });
  }
}

// ==============================
// BORRADOR DE FACTURA
// Se guarda en sessionStorage para no perder los productos
// al ir a "Administrar clientes" o al volver desde la revisión.
// ==============================

export function obtenerBorradorFactura() {
  try {
    return JSON.parse(sessionStorage.getItem(BORRADOR_KEY)) ?? {};
  } catch {
    return {};
  }
}

export function guardarBorradorFactura(borrador) {
  sessionStorage.setItem(BORRADOR_KEY, JSON.stringify(borrador));
}

export function limpiarBorradorFactura() {
  sessionStorage.removeItem(BORRADOR_KEY);
}
