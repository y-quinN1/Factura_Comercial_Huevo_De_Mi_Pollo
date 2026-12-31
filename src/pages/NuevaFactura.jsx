import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../components/Header";
import {
  listarClientes,
  listarProductos,
  obtenerSiguienteNumeroApp,
} from "../services/data";
import {
  obtenerBorradorFactura,
  guardarBorradorFactura,
  limpiarBorradorFactura,
} from "../services/storage";
import { calcularSubtotalLinea, calcularTotales } from "../utils/calculos";
import { formatoCordobas } from "../utils/formatCurrency";
import { formatearNumeroFactura } from "../utils/facturaNumber";

function NuevaFactura() {
  const navigate = useNavigate();

  // El borrador conserva cliente, productos y descuento si el usuario
  // va a "Administrar clientes" o vuelve desde la revisión.
  const [borradorInicial] = useState(obtenerBorradorFactura);

  const [numeroFactura, setNumeroFactura] = useState(null);
  const [fecha] = useState(() => new Date().toLocaleDateString("es-NI"));

  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [cliente, setCliente] = useState(borradorInicial.cliente ?? "");
  const [detalles, setDetalles] = useState(borradorInicial.detalles ?? []);
  const [descuento, setDescuento] = useState(borradorInicial.descuento ?? "");

  const [producto, setProducto] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [precio, setPrecio] = useState("");

  const numeroFacturaFormateado = formatearNumeroFactura(numeroFactura);

  // =========================================
  // CARGA DE DATOS
  // =========================================

  useEffect(() => {
    let vigente = true;

    async function cargarDatos() {
      try {
        const [numero, clientesData, productosData] = await Promise.all([
          obtenerSiguienteNumeroApp(),
          listarClientes(),
          listarProductos(),
        ]);

        if (!vigente) return;

        setNumeroFactura(numero);
        setClientes(clientesData);
        setProductos(productosData);
      } catch (error) {
        console.error("Error cargando datos de la factura:", error);
        alert("No se pudieron cargar los datos de la factura.");
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarDatos();

    return () => {
      vigente = false;
    };
  }, []);

  // Guardar el borrador cada vez que cambia.
  useEffect(() => {
    guardarBorradorFactura({ cliente, detalles, descuento });
  }, [cliente, detalles, descuento]);

  // =========================================
  // CÁLCULOS
  // =========================================

  const clienteSeleccionado = clientes.find(
    (item) => String(item.id) === String(cliente)
  );

  const totales = calcularTotales(detalles, descuento);
  const descuentoExcede = Number(descuento) > totales.subtotal;

  // =========================================
  // PRODUCTOS
  // =========================================

  const seleccionarProducto = (productoId) => {
    setProducto(productoId);

    const productoSeleccionado = productos.find(
      (item) => String(item.id) === String(productoId)
    );

    setPrecio(productoSeleccionado ? productoSeleccionado.precio : "");
  };

  const agregarProducto = () => {
    const productoSeleccionado = productos.find(
      (item) => String(item.id) === String(producto)
    );

    if (!productoSeleccionado) {
      alert("Selecciona un producto.");
      return;
    }

    const cantidadNumero = Number(cantidad);
    const precioNumero = Number(precio);

    if (cantidad === "" || !Number.isFinite(cantidadNumero) || cantidadNumero <= 0) {
      alert("La cantidad debe ser mayor que 0.");
      return;
    }

    if (precio === "" || !Number.isFinite(precioNumero) || precioNumero < 0) {
      alert("Introduce un precio válido.");
      return;
    }

    setDetalles((actuales) => [
      ...actuales,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        productoId: productoSeleccionado.id,
        producto: productoSeleccionado.nombre,
        unidad: productoSeleccionado.unidad,
        cantidad: cantidadNumero,
        precio: precioNumero,
        subtotal: calcularSubtotalLinea(cantidadNumero, precioNumero),
      },
    ]);

    setProducto("");
    setCantidad(1);
    setPrecio("");
  };

  const eliminarProducto = (id) => {
    setDetalles((actuales) => actuales.filter((detalle) => detalle.id !== id));
  };

  const limpiarFactura = () => {
    if (!window.confirm("¿Deseas descartar esta factura y empezar de nuevo?")) {
      return;
    }

    limpiarBorradorFactura();
    setCliente("");
    setDetalles([]);
    setDescuento("");
  };

  // =========================================
  // REVISAR FACTURA
  // =========================================

  const revisarFactura = () => {
    if (numeroFactura === null) {
      alert("No se pudo obtener el número de factura.");
      return;
    }

    if (!clienteSeleccionado) {
      alert("Selecciona un cliente.");
      return;
    }

    if (detalles.length === 0) {
      alert("Agrega al menos un producto.");
      return;
    }

    if (Number(descuento) < 0 || descuentoExcede) {
      alert("El descuento debe estar entre 0 y el subtotal.");
      return;
    }

    navigate("/facturas/revision", {
      state: {
        factura: {
          numero: numeroFacturaFormateado,
          fecha,
          clienteId: clienteSeleccionado.id,
          clienteNombre: clienteSeleccionado.nombre,
          ...totales,
          detalles,
        },
      },
    });
  };

  const productosActivos = productos.filter((item) => item.activo);

  return (
    <div className="page">
      <Header
        titulo="Nueva factura"
        subtitulo={`Factura Nº ${numeroFacturaFormateado}`}
        volverA="/"
      />

      <main className="page-content">
        {cargando && <p className="loading-text">Cargando datos...</p>}

        {/* DATOS DE FACTURA */}
        <section className="invoice-card">
          <div className="section-title">
            <h2>Datos de la factura</h2>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="factura-numero">Número</label>
              <input
                id="factura-numero"
                type="text"
                value={numeroFacturaFormateado}
                disabled
              />
            </div>

            <div className="form-group">
              <label htmlFor="factura-fecha">Fecha</label>
              <input id="factura-fecha" type="text" value={fecha} disabled />
            </div>
          </div>
        </section>

        {/* CLIENTE */}
        <section className="invoice-card">
          <div className="section-title">
            <h2>Cliente</h2>
          </div>

          <div className="form-group">
            <label htmlFor="factura-cliente">Seleccionar cliente</label>

            <select
              id="factura-cliente"
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
            >
              <option value="">Selecciona un cliente</option>

              {clientes.map((clienteItem) => (
                <option key={clienteItem.id} value={clienteItem.id}>
                  {clienteItem.nombre}
                </option>
              ))}
            </select>
          </div>

          {clienteSeleccionado && (
            <div className="selected-client">
              <strong>{clienteSeleccionado.nombre}</strong>

              {clienteSeleccionado.direccion && (
                <span>Dirección: {clienteSeleccionado.direccion}</span>
              )}

              {clienteSeleccionado.telefono && (
                <span>Teléfono: {clienteSeleccionado.telefono}</span>
              )}

              {clienteSeleccionado.identificacion && (
                <span>RUC / ID: {clienteSeleccionado.identificacion}</span>
              )}
            </div>
          )}

          <button
            className="secondary-button"
            type="button"
            onClick={() => navigate("/clientes")}
          >
            + Administrar clientes
          </button>
        </section>

        {/* AGREGAR PRODUCTO */}
        <section className="invoice-card">
          <div className="section-title">
            <h2>Agregar producto</h2>
          </div>

          <div className="form-group">
            <label htmlFor="factura-producto">Producto</label>

            <select
              id="factura-producto"
              value={producto}
              onChange={(e) => seleccionarProducto(e.target.value)}
            >
              <option value="">Selecciona un producto</option>

              {productosActivos.map((productoItem) => (
                <option key={productoItem.id} value={productoItem.id}>
                  {productoItem.nombre} — {formatoCordobas(productoItem.precio)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="factura-cantidad">Cantidad</label>
              <input
                id="factura-cantidad"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="factura-precio">Precio unitario</label>
              <input
                id="factura-precio"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
              />
            </div>
          </div>

          <button
            className="add-product-button"
            type="button"
            onClick={agregarProducto}
          >
            + Agregar producto
          </button>
        </section>

        {/* DETALLE */}
        <section className="invoice-card">
          <div className="section-title">
            <h2>Detalle de factura</h2>
          </div>

          {detalles.length === 0 ? (
            <div className="empty-details">No hay productos agregados.</div>
          ) : (
            <div className="invoice-details">
              {detalles.map((detalle) => (
                <div className="detail-item" key={detalle.id}>
                  <div className="detail-info">
                    <strong>{detalle.producto}</strong>
                    <span>
                      {detalle.cantidad} {detalle.unidad} ×{" "}
                      {formatoCordobas(detalle.precio)}
                    </span>
                  </div>

                  <div className="detail-right">
                    <strong>{formatoCordobas(detalle.subtotal)}</strong>

                    <button
                      type="button"
                      className="delete-button"
                      aria-label={`Quitar ${detalle.producto}`}
                      onClick={() => eliminarProducto(detalle.id)}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="form-group discount-group">
            <label htmlFor="factura-descuento">Descuento (C$)</label>
            <input
              id="factura-descuento"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={descuento}
              onChange={(e) => setDescuento(e.target.value)}
            />
            {descuentoExcede && (
              <small className="field-error">
                El descuento no puede ser mayor que el subtotal.
              </small>
            )}
          </div>

          <div className="invoice-summary">
            <div>
              <span>Subtotal</span>
              <strong>{formatoCordobas(totales.subtotal)}</strong>
            </div>

            <div>
              <span>Descuento</span>
              <strong>{formatoCordobas(totales.descuento)}</strong>
            </div>

            <div className="invoice-total">
              <span>Total</span>
              <strong>{formatoCordobas(totales.total)}</strong>
            </div>
          </div>
        </section>

        <div className="invoice-actions">
          <button
            className="primary-button"
            type="button"
            onClick={revisarFactura}
            disabled={cargando}
          >
            Revisar factura →
          </button>

          {(detalles.length > 0 || cliente) && (
            <button
              className="secondary-button danger"
              type="button"
              onClick={limpiarFactura}
            >
              Descartar factura
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export default NuevaFactura;
