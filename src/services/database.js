import {
  CapacitorSQLite,
  SQLiteConnection,
} from "@capacitor-community/sqlite";
import { Capacitor } from "@capacitor/core";

import {
  clientesIniciales,
  configuracionInicial,
  productosIniciales,
} from "./storage";
import { numeroFacturaANumero } from "../utils/facturaNumber";

const sqlite = new SQLiteConnection(CapacitorSQLite);
const DB_NAME = "factura_ehdmp";
const DB_VERSION = 2;

let db = null;
let inicializacionEnCurso = null;

// ==========================================
// DEFINICIÓN DE TABLAS
// ==========================================

const COLUMNAS_FACTURAS =
  "id, numero, fecha, cliente_id, cliente_nombre, subtotal, descuento, total";

const COLUMNAS_DETALLE =
  "id, factura_id, producto_id, producto, unidad, cantidad, precio, subtotal";

// Al eliminar un cliente, sus facturas se conservan (cliente_id = NULL)
// porque ya guardan una copia del nombre en cliente_nombre.
const sqlTablaFacturas = (nombre) => `
  CREATE TABLE IF NOT EXISTS ${nombre} (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero TEXT NOT NULL UNIQUE,
    fecha TEXT NOT NULL,
    cliente_id INTEGER,
    cliente_nombre TEXT NOT NULL,
    subtotal REAL NOT NULL DEFAULT 0,
    descuento REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL DEFAULT 0,
    FOREIGN KEY (cliente_id)
      REFERENCES clientes(id)
      ON DELETE SET NULL
  );
`;

// Al eliminar un producto, el detalle se conserva (producto_id = NULL)
// porque ya guarda el nombre, la unidad y el precio usados.
const sqlTablaDetalle = (nombre) => `
  CREATE TABLE IF NOT EXISTS ${nombre} (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    factura_id INTEGER NOT NULL,
    producto_id INTEGER,
    producto TEXT NOT NULL,
    unidad TEXT,
    cantidad REAL NOT NULL,
    precio REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY (factura_id)
      REFERENCES facturas(id)
      ON DELETE CASCADE,
    FOREIGN KEY (producto_id)
      REFERENCES productos(id)
      ON DELETE SET NULL
  );
`;

// ==========================================
// CONEXIÓN
// ==========================================

export async function inicializarBaseDatos() {
  // En el navegador se usa localStorage (storage.js).
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  if (db) {
    return db;
  }

  // Evita abrir dos conexiones si se llama varias veces a la vez.
  if (!inicializacionEnCurso) {
    inicializacionEnCurso = abrirConexion().catch((error) => {
      inicializacionEnCurso = null;
      console.error("Error inicializando SQLite:", error);
      throw error;
    });
  }

  return inicializacionEnCurso;
}

async function abrirConexion() {
  const consistencia = await sqlite.checkConnectionsConsistency();
  const existeConexion = (await sqlite.isConnection(DB_NAME, false)).result;

  const conexion =
    consistencia.result && existeConexion
      ? await sqlite.retrieveConnection(DB_NAME, false)
      : await sqlite.createConnection(
          DB_NAME,
          false,
          "no-encryption",
          DB_VERSION,
          false
        );

  const abierta = (await conexion.isDBOpen()).result;

  if (!abierta) {
    await conexion.open();
  }

  // Los PRAGMA no funcionan dentro de una transacción,
  // por eso se ejecutan con transaction = false.
  await conexion.execute("PRAGMA foreign_keys = ON;", false);

  await prepararEsquema(conexion);

  db = conexion;

  return db;
}

async function obtenerDB() {
  const database = await inicializarBaseDatos();

  if (!database) {
    throw new Error("SQLite solo está disponible en Android.");
  }

  return database;
}

// ==========================================
// ESQUEMA Y MIGRACIONES
// ==========================================

async function existeTabla(conexion, tabla) {
  const resultado = await conexion.query(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?;",
    [tabla]
  );

  return (resultado.values ?? []).length > 0;
}

async function prepararEsquema(conexion) {
  const clientesExistian = await existeTabla(conexion, "clientes");
  const productosExistian = await existeTabla(conexion, "productos");

  await conexion.execute(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      direccion TEXT,
      telefono TEXT,
      identificacion TEXT,
      activo INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT,
      precio REAL NOT NULL DEFAULT 0,
      unidad TEXT NOT NULL DEFAULT 'Unidad',
      activo INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS configuracion (
      id INTEGER PRIMARY KEY NOT NULL,
      nombre_negocio TEXT NOT NULL,
      propietario TEXT,
      direccion TEXT,
      telefono TEXT,
      correo TEXT,
      ruc TEXT,
      siguiente_numero_factura INTEGER NOT NULL
    );

    ${sqlTablaFacturas("facturas")}

    ${sqlTablaDetalle("detalle_factura")}

    DROP TABLE IF EXISTS empresa;
  `);

  await migrarLlavesForaneas(conexion);

  await conexion.execute(`
    CREATE INDEX IF NOT EXISTS idx_detalle_factura_factura
      ON detalle_factura (factura_id);
  `);

  // Primera instalación: cargar cliente general y productos iniciales.
  if (!clientesExistian) {
    for (const cliente of clientesIniciales) {
      await conexion.run(
        `
          INSERT INTO clientes (nombre, direccion, telefono, identificacion, activo)
          VALUES (?, ?, ?, ?, ?);
        `,
        [
          cliente.nombre,
          cliente.direccion,
          cliente.telefono,
          cliente.identificacion,
          cliente.activo ? 1 : 0,
        ]
      );
    }
  }

  if (!productosExistian) {
    for (const producto of productosIniciales) {
      await conexion.run(
        `
          INSERT INTO productos (nombre, descripcion, precio, unidad, activo)
          VALUES (?, ?, ?, ?, ?);
        `,
        [
          producto.nombre,
          producto.descripcion,
          producto.precio,
          producto.unidad,
          producto.activo ? 1 : 0,
        ]
      );
    }
  }
}

async function llaveRequiereMigracion(conexion, tabla, columna) {
  const resultado = await conexion.query(`PRAGMA foreign_key_list(${tabla});`);

  const llave = (resultado.values ?? []).find(
    (item) => item.from === columna
  );

  return (
    Boolean(llave) &&
    String(llave.on_delete).toUpperCase() !== "SET NULL"
  );
}

// Las bases creadas con la versión anterior no tenían ON DELETE SET NULL,
// lo que impedía eliminar clientes o productos usados en facturas.
// SQLite no permite modificar llaves foráneas, así que se reconstruyen
// las tablas conservando todos los datos.
async function migrarLlavesForaneas(conexion) {
  const migrarFacturas = await llaveRequiereMigracion(
    conexion,
    "facturas",
    "cliente_id"
  );

  const migrarDetalle = await llaveRequiereMigracion(
    conexion,
    "detalle_factura",
    "producto_id"
  );

  if (!migrarFacturas && !migrarDetalle) {
    return;
  }

  await conexion.execute("PRAGMA foreign_keys = OFF;", false);

  try {
    await conexion.execute(`
      ${sqlTablaFacturas("facturas_nueva")}
      INSERT INTO facturas_nueva (${COLUMNAS_FACTURAS})
        SELECT ${COLUMNAS_FACTURAS} FROM facturas;

      ${sqlTablaDetalle("detalle_factura_nueva")}
      INSERT INTO detalle_factura_nueva (${COLUMNAS_DETALLE})
        SELECT ${COLUMNAS_DETALLE} FROM detalle_factura;

      DROP TABLE detalle_factura;
      DROP TABLE facturas;

      ALTER TABLE facturas_nueva RENAME TO facturas;
      ALTER TABLE detalle_factura_nueva RENAME TO detalle_factura;
    `);
  } finally {
    await conexion.execute("PRAGMA foreign_keys = ON;", false);
  }
}

// ==========================================
// CLIENTES
// ==========================================

export async function obtenerClientesDB() {
  const database = await obtenerDB();

  const resultado = await database.query(`
    SELECT * FROM clientes ORDER BY nombre COLLATE NOCASE ASC;
  `);

  return resultado.values ?? [];
}

export async function crearClienteDB(cliente) {
  const database = await obtenerDB();

  const resultado = await database.run(
    `
      INSERT INTO clientes (nombre, direccion, telefono, identificacion, activo)
      VALUES (?, ?, ?, ?, ?);
    `,
    [
      cliente.nombre,
      cliente.direccion ?? "",
      cliente.telefono ?? "",
      cliente.identificacion ?? "",
      cliente.activo === false ? 0 : 1,
    ]
  );

  return resultado.changes?.lastId;
}

export async function actualizarClienteDB(id, cliente) {
  const database = await obtenerDB();

  await database.run(
    `
      UPDATE clientes
      SET nombre = ?, direccion = ?, telefono = ?, identificacion = ?, activo = ?
      WHERE id = ?;
    `,
    [
      cliente.nombre,
      cliente.direccion ?? "",
      cliente.telefono ?? "",
      cliente.identificacion ?? "",
      cliente.activo === false ? 0 : 1,
      id,
    ]
  );
}

export async function eliminarClienteDB(id) {
  const database = await obtenerDB();

  await database.run("DELETE FROM clientes WHERE id = ?;", [id]);
}

// ==========================================
// PRODUCTOS
// ==========================================

export async function obtenerProductosDB() {
  const database = await obtenerDB();

  const resultado = await database.query(`
    SELECT * FROM productos ORDER BY nombre COLLATE NOCASE ASC;
  `);

  return resultado.values ?? [];
}

export async function crearProductoDB(producto) {
  const database = await obtenerDB();

  const resultado = await database.run(
    `
      INSERT INTO productos (nombre, descripcion, precio, unidad, activo)
      VALUES (?, ?, ?, ?, ?);
    `,
    [
      producto.nombre,
      producto.descripcion ?? "",
      Number(producto.precio) || 0,
      producto.unidad || "Unidad",
      producto.activo === false ? 0 : 1,
    ]
  );

  return resultado.changes?.lastId;
}

export async function actualizarProductoDB(id, producto) {
  const database = await obtenerDB();

  await database.run(
    `
      UPDATE productos
      SET nombre = ?, descripcion = ?, precio = ?, unidad = ?, activo = ?
      WHERE id = ?;
    `,
    [
      producto.nombre,
      producto.descripcion ?? "",
      Number(producto.precio) || 0,
      producto.unidad || "Unidad",
      producto.activo === false ? 0 : 1,
      id,
    ]
  );
}

export async function eliminarProductoDB(id) {
  const database = await obtenerDB();

  await database.run("DELETE FROM productos WHERE id = ?;", [id]);
}

// ==========================================
// FACTURAS
// ==========================================

export async function existeNumeroFacturaDB(numero) {
  const database = await obtenerDB();

  const resultado = await database.query(
    "SELECT id FROM facturas WHERE numero = ? LIMIT 1;",
    [numero]
  );

  return (resultado.values ?? []).length > 0;
}

// Guarda la factura, su detalle y avanza el número de factura
// dentro de UNA sola transacción: o se guarda todo o nada.
export async function crearFacturaDB(factura) {
  const database = await obtenerDB();

  // Garantiza que exista la fila de configuración antes de la transacción.
  await obtenerConfiguracionDB();

  const numeroEntero = numeroFacturaANumero(factura.numero);

  await database.beginTransaction();

  try {
    const resultadoFactura = await database.run(
      `
        INSERT INTO facturas
          (numero, fecha, cliente_id, cliente_nombre, subtotal, descuento, total)
        VALUES (?, ?, ?, ?, ?, ?, ?);
      `,
      [
        factura.numero,
        factura.fecha,
        factura.clienteId ?? null,
        factura.clienteNombre,
        Number(factura.subtotal) || 0,
        Number(factura.descuento) || 0,
        Number(factura.total) || 0,
      ],
      false
    );

    const facturaId = resultadoFactura.changes?.lastId;

    for (const detalle of factura.detalles) {
      await database.run(
        `
          INSERT INTO detalle_factura
            (factura_id, producto_id, producto, unidad, cantidad, precio, subtotal)
          VALUES (?, ?, ?, ?, ?, ?, ?);
        `,
        [
          facturaId,
          detalle.productoId ?? null,
          detalle.producto,
          detalle.unidad ?? "Unidad",
          Number(detalle.cantidad),
          Number(detalle.precio),
          Number(detalle.subtotal),
        ],
        false
      );
    }

    if (numeroEntero !== null) {
      await database.run(
        `
          UPDATE configuracion
          SET siguiente_numero_factura = MAX(siguiente_numero_factura, ?)
          WHERE id = 1;
        `,
        [numeroEntero + 1],
        false
      );
    }

    await database.commitTransaction();

    return facturaId;
  } catch (error) {
    try {
      await database.rollbackTransaction();
    } catch (errorRollback) {
      console.error("Error revirtiendo la transacción:", errorRollback);
    }

    console.error("Error creando factura:", error);
    throw error;
  }
}

export async function obtenerFacturasDB() {
  const database = await obtenerDB();

  const resultadoFacturas = await database.query(
    "SELECT * FROM facturas ORDER BY id DESC;"
  );

  // Una sola consulta para todos los detalles (en lugar de una por factura).
  const resultadoDetalles = await database.query(
    "SELECT * FROM detalle_factura ORDER BY factura_id ASC, id ASC;"
  );

  const detallesPorFactura = new Map();

  for (const detalle of resultadoDetalles.values ?? []) {
    const lista = detallesPorFactura.get(detalle.factura_id) ?? [];
    lista.push(detalle);
    detallesPorFactura.set(detalle.factura_id, lista);
  }

  return (resultadoFacturas.values ?? []).map((factura) => ({
    ...factura,
    detalles: detallesPorFactura.get(factura.id) ?? [],
  }));
}

// ==========================================
// CONFIGURACIÓN
// ==========================================

export async function obtenerConfiguracionDB() {
  const database = await obtenerDB();

  const resultado = await database.query(
    "SELECT * FROM configuracion WHERE id = 1 LIMIT 1;"
  );

  const configuracion = resultado.values?.[0];

  if (!configuracion) {
    await guardarConfiguracionDB(configuracionInicial);
    return { ...configuracionInicial };
  }

  return {
    nombreNegocio: configuracion.nombre_negocio ?? "",
    propietario: configuracion.propietario ?? "",
    direccion: configuracion.direccion ?? "",
    telefono: configuracion.telefono ?? "",
    correo: configuracion.correo ?? "",
    ruc: configuracion.ruc ?? "",
    siguienteNumeroFactura: configuracion.siguiente_numero_factura,
  };
}

export async function guardarConfiguracionDB(configuracion) {
  const database = await obtenerDB();

  await database.run(
    `
      INSERT OR REPLACE INTO configuracion
        (id, nombre_negocio, propietario, direccion, telefono, correo, ruc,
         siguiente_numero_factura)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?);
    `,
    [
      1,
      configuracion.nombreNegocio ?? "",
      configuracion.propietario ?? "",
      configuracion.direccion ?? "",
      configuracion.telefono ?? "",
      configuracion.correo ?? "",
      configuracion.ruc ?? "",
      Number(configuracion.siguienteNumeroFactura),
    ]
  );
}
