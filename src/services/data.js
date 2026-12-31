// ==========================================
// CAPA DE DATOS ÚNICA
// Todas las páginas deben usar SOLO estas funciones.
// - Android: SQLite (database.js)
// - Navegador: localStorage (storage.js)
// Los datos se devuelven siempre con el mismo formato (camelCase).
// ==========================================

import { Capacitor } from "@capacitor/core";

import * as storage from "./storage";
import * as sqlite from "./database";
import {
  formatearNumeroFactura,
  numeroFacturaANumero,
} from "../utils/facturaNumber";

function esNativo() {
  return Capacitor.isNativePlatform();
}

function ordenarPorNombre(lista) {
  return [...lista].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" })
  );
}

// ==========================================
// NORMALIZACIÓN
// ==========================================

function normalizarCliente(cliente) {
  return {
    id: cliente.id,
    nombre: cliente.nombre ?? "",
    direccion: cliente.direccion ?? "",
    telefono: cliente.telefono ?? "",
    identificacion: cliente.identificacion ?? "",
    activo: cliente.activo === undefined ? true : Boolean(cliente.activo),
  };
}

function normalizarProducto(producto) {
  return {
    id: producto.id,
    nombre: producto.nombre ?? "",
    descripcion: producto.descripcion ?? "",
    precio: Number(producto.precio) || 0,
    unidad: producto.unidad || "Unidad",
    activo: producto.activo === undefined ? true : Boolean(producto.activo),
  };
}

function normalizarDetalle(detalle) {
  return {
    id: detalle.id,
    productoId: detalle.productoId ?? detalle.producto_id ?? null,
    producto: detalle.producto ?? "",
    unidad: detalle.unidad ?? "Unidad",
    cantidad: Number(detalle.cantidad) || 0,
    precio: Number(detalle.precio) || 0,
    subtotal: Number(detalle.subtotal) || 0,
  };
}

function normalizarFactura(factura) {
  return {
    id: factura.id,
    numero: formatearNumeroFactura(factura.numero),
    fecha: factura.fecha ?? "",
    clienteId: factura.clienteId ?? factura.cliente_id ?? null,
    clienteNombre: factura.clienteNombre ?? factura.cliente_nombre ?? "",
    subtotal: Number(factura.subtotal) || 0,
    descuento: Number(factura.descuento) || 0,
    total: Number(factura.total) || 0,
    detalles: (factura.detalles ?? []).map(normalizarDetalle),
  };
}

// ==========================================
// CLIENTES
// ==========================================

export async function listarClientes() {
  const clientes = esNativo()
    ? await sqlite.obtenerClientesDB()
    : storage.obtenerClientes();

  return ordenarPorNombre(clientes.map(normalizarCliente));
}

export async function crearCliente(cliente) {
  if (esNativo()) {
    const id = await sqlite.crearClienteDB(cliente);
    return normalizarCliente({ ...cliente, id });
  }

  const nuevoCliente = normalizarCliente({ ...cliente, id: Date.now() });

  storage.guardarClientes([...storage.obtenerClientes(), nuevoCliente]);

  return nuevoCliente;
}

export async function editarCliente(id, cliente) {
  if (esNativo()) {
    await sqlite.actualizarClienteDB(id, cliente);
    return;
  }

  storage.guardarClientes(
    storage
      .obtenerClientes()
      .map((item) => (item.id === id ? { ...item, ...cliente, id } : item))
  );
}

export async function borrarCliente(id) {
  if (esNativo()) {
    await sqlite.eliminarClienteDB(id);
    return;
  }

  storage.guardarClientes(
    storage.obtenerClientes().filter((cliente) => cliente.id !== id)
  );
}

// ==========================================
// PRODUCTOS
// ==========================================

export async function listarProductos() {
  const productos = esNativo()
    ? await sqlite.obtenerProductosDB()
    : storage.obtenerProductos();

  return ordenarPorNombre(productos.map(normalizarProducto));
}

export async function crearProducto(producto) {
  if (esNativo()) {
    const id = await sqlite.crearProductoDB(producto);
    return normalizarProducto({ ...producto, id });
  }

  const nuevoProducto = normalizarProducto({ ...producto, id: Date.now() });

  storage.guardarProductos([...storage.obtenerProductos(), nuevoProducto]);

  return nuevoProducto;
}

export async function editarProducto(id, producto) {
  if (esNativo()) {
    await sqlite.actualizarProductoDB(id, producto);
    return;
  }

  storage.guardarProductos(
    storage
      .obtenerProductos()
      .map((item) => (item.id === id ? { ...item, ...producto, id } : item))
  );
}

export async function borrarProducto(id) {
  if (esNativo()) {
    await sqlite.eliminarProductoDB(id);
    return;
  }

  storage.guardarProductos(
    storage.obtenerProductos().filter((producto) => producto.id !== id)
  );
}

// ==========================================
// CONFIGURACIÓN Y NUMERACIÓN
// ==========================================

export async function obtenerConfiguracionApp() {
  return esNativo()
    ? await sqlite.obtenerConfiguracionDB()
    : storage.obtenerConfiguracion();
}

export async function guardarConfiguracionApp(configuracion) {
  if (esNativo()) {
    await sqlite.guardarConfiguracionDB(configuracion);
    return;
  }

  storage.guardarConfiguracion(configuracion);
}

export async function obtenerSiguienteNumeroApp() {
  const configuracion = await obtenerConfiguracionApp();

  return configuracion.siguienteNumeroFactura;
}

// ==========================================
// FACTURAS
// ==========================================

export class NumeroFacturaDuplicadoError extends Error {
  constructor(numero) {
    super(
      `Ya existe una factura con el número ${numero}. ` +
        "Cambia el próximo número en Configuración."
    );
    this.name = "NumeroFacturaDuplicadoError";
  }
}

// Facturas ordenadas de la más reciente a la más antigua.
export async function listarFacturas() {
  const facturas = esNativo()
    ? await sqlite.obtenerFacturasDB()
    : [...storage.obtenerFacturas()].reverse();

  return facturas.map(normalizarFactura);
}

export async function existeNumeroFactura(numero) {
  const numeroFormateado = formatearNumeroFactura(numero);

  if (esNativo()) {
    return sqlite.existeNumeroFacturaDB(numeroFormateado);
  }

  return storage
    .obtenerFacturas()
    .some(
      (factura) => formatearNumeroFactura(factura.numero) === numeroFormateado
    );
}

export async function guardarFactura(factura) {
  const numero = formatearNumeroFactura(factura.numero);

  if (await existeNumeroFactura(numero)) {
    throw new NumeroFacturaDuplicadoError(numero);
  }

  const facturaFinal = { ...factura, numero };

  if (esNativo()) {
    // Incluye el avance del número de factura en la misma transacción.
    return sqlite.crearFacturaDB(facturaFinal);
  }

  const nuevaFactura = { ...facturaFinal, id: Date.now() };

  storage.guardarFacturas([...storage.obtenerFacturas(), nuevaFactura]);

  const numeroEntero = numeroFacturaANumero(numero);

  if (numeroEntero !== null) {
    storage.asegurarSiguienteNumeroFactura(numeroEntero + 1);
  }

  return nuevaFactura.id;
}
