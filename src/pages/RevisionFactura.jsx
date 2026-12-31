import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Header from "../components/Header";
import {
  guardarFactura,
  obtenerConfiguracionApp,
  NumeroFacturaDuplicadoError,
} from "../services/data";
import { generarPDF } from "../services/pdf";
import { limpiarBorradorFactura } from "../services/storage";
import { formatoCordobas } from "../utils/formatCurrency";

function RevisionFactura() {
  const location = useLocation();
  const navigate = useNavigate();
  const facturaRef = useRef(null);

  const factura = location.state?.factura;
  const desdeHistorial = location.state?.desdeHistorial === true;

  const [configuracion, setConfiguracion] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [generandoPDF, setGenerandoPDF] = useState(false);

  // Los datos del negocio vienen de SQLite (Android) o localStorage (web).
  useEffect(() => {
    let vigente = true;

    obtenerConfiguracionApp()
      .then((datos) => {
        if (vigente) setConfiguracion(datos);
      })
      .catch((error) => {
        console.error("Error cargando configuración:", error);
        alert("No se pudieron cargar los datos del negocio.");
      });

    return () => {
      vigente = false;
    };
  }, []);

  if (!factura) {
    return (
      <div className="page">
        <Header titulo="Revisar factura" volverA="/" />

        <main className="page-content">
          <div className="empty-records">No hay factura para revisar.</div>

          <button
            type="button"
            className="primary-button spaced"
            onClick={() => navigate("/facturas/nueva")}
          >
            Crear nueva factura
          </button>
        </main>
      </div>
    );
  }

  async function descargarPDF() {
    setGenerandoPDF(true);

    try {
      await generarPDF(facturaRef.current, factura.numero);
    } catch (error) {
      console.error("Error al generar PDF:", error);
      alert("No se pudo generar el PDF.");
    } finally {
      setGenerandoPDF(false);
    }
  }

  async function confirmarFactura() {
    if (guardando) return;

    setGuardando(true);

    try {
      await guardarFactura(factura);
      limpiarBorradorFactura();
      navigate("/historial", { replace: true });
    } catch (error) {
      console.error("Error guardando factura:", error);

      alert(
        error instanceof NumeroFacturaDuplicadoError
          ? error.message
          : "Ocurrió un error al guardar la factura."
      );

      setGuardando(false);
    }
  }

  const ocupado = guardando || generandoPDF;

  return (
    <div className="page review-page">
      <Header
        titulo={desdeHistorial ? `Factura Nº ${factura.numero}` : "Revisar factura"}
        subtitulo={
          desdeHistorial
            ? factura.clienteNombre
            : "Verifica los datos antes de confirmar"
        }
        volverA={-1}
      />

      <main className="review-content">
        <div className="invoice-paper" ref={facturaRef}>
          {/* ENCABEZADO */}
          <div className="paper-header">
            <div className="paper-business">
              {configuracion ? (
                <>
                  <h2>{configuracion.nombreNegocio}</h2>
                  {configuracion.propietario && <p>{configuracion.propietario}</p>}
                  {configuracion.direccion && <p>{configuracion.direccion}</p>}
                  {configuracion.telefono && <p>Tel: {configuracion.telefono}</p>}
                  {configuracion.correo && <p>{configuracion.correo}</p>}
                  {configuracion.ruc && <p>RUC: {configuracion.ruc}</p>}
                </>
              ) : (
                <p>Cargando datos del negocio...</p>
              )}
            </div>

            <div className="paper-invoice-number">
              <strong>FACTURA</strong>
              <span>Nº {factura.numero}</span>
            </div>
          </div>

          {/* DATOS */}
          <div className="paper-data">
            <div>
              <strong>Fecha:</strong> <span>{factura.fecha}</span>
            </div>

            <div>
              <strong>Cliente:</strong> <span>{factura.clienteNombre}</span>
            </div>
          </div>

          {/* PRODUCTOS */}
          <div className="invoice-table-wrapper">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Cant.</th>
                  <th>Descripción</th>
                  <th>Precio unit.</th>
                  <th>Total</th>
                </tr>
              </thead>

              <tbody>
                {factura.detalles.map((detalle, index) => (
                  <tr key={detalle.id ?? index}>
                    <td>{detalle.cantidad}</td>
                    <td>
                      {detalle.producto}
                      {detalle.unidad && detalle.unidad !== "Unidad" && (
                        <> ({detalle.unidad})</>
                      )}
                    </td>
                    <td>{formatoCordobas(detalle.precio)}</td>
                    <td>{formatoCordobas(detalle.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* TOTALES */}
          <div className="paper-totals">
            <div className="paper-total">
              <span>Subtotal:</span>
              <strong>{formatoCordobas(factura.subtotal)}</strong>
            </div>

            <div className="paper-total">
              <span>Descuento:</span>
              <strong>{formatoCordobas(factura.descuento)}</strong>
            </div>

            <div className="paper-total">
              <span>Total:</span>
              <strong>{formatoCordobas(factura.total)}</strong>
            </div>
          </div>

          {/* FIRMAS */}
          <div className="paper-signatures">
            <div>
              <div className="signature-line"></div>
              <span>Recibí Conforme</span>
            </div>

            <div>
              <div className="signature-line"></div>
              <span>Entregué Conforme</span>
            </div>
          </div>
        </div>

        {/* BOTONES */}
        <div className="review-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate(-1)}
            disabled={ocupado}
          >
            ← Volver
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={descargarPDF}
            disabled={ocupado || !configuracion}
          >
            {generandoPDF ? "Generando..." : "📄 Generar PDF"}
          </button>

          {!desdeHistorial && (
            <button
              type="button"
              className="primary-button"
              onClick={confirmarFactura}
              disabled={ocupado}
            >
              {guardando ? "Guardando..." : "Confirmar factura"}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export default RevisionFactura;
