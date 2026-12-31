import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../components/Header";
import { listarFacturas } from "../services/data";
import { formatoCordobas } from "../utils/formatCurrency";

function Historial() {
  const navigate = useNavigate();

  const [facturas, setFacturas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    let vigente = true;

    async function cargarFacturas() {
      try {
        const datos = await listarFacturas();
        if (vigente) setFacturas(datos);
      } catch (error) {
        console.error("Error cargando facturas:", error);
        alert("No se pudo cargar el historial de facturas.");
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarFacturas();

    return () => {
      vigente = false;
    };
  }, []);

  const texto = busqueda.trim().toLowerCase();

  // Ya vienen ordenadas de la más reciente a la más antigua.
  const facturasFiltradas = facturas.filter(
    (factura) =>
      factura.numero.toLowerCase().includes(texto) ||
      factura.clienteNombre.toLowerCase().includes(texto) ||
      factura.fecha.toLowerCase().includes(texto)
  );

  function verFactura(factura) {
    navigate("/facturas/revision", {
      state: { factura, desdeHistorial: true },
    });
  }

  return (
    <div className="page">
      <Header titulo="Historial" subtitulo="Facturas realizadas" volverA="/" />

      <main className="page-content">
        <div className="search-box">
          <input
            type="search"
            placeholder="Buscar por número, cliente o fecha..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <section className="records-list">
          {cargando ? (
            <p className="loading-text">Cargando facturas...</p>
          ) : facturasFiltradas.length === 0 ? (
            <div className="empty-records">
              {busqueda
                ? "No se encontraron facturas."
                : "Todavía no hay facturas."}
            </div>
          ) : (
            facturasFiltradas.map((factura) => (
              <article className="record-card" key={factura.id}>
                <div className="record-main">
                  <div className="record-icon">🧾</div>

                  <div className="record-info">
                    <strong>Factura Nº {factura.numero}</strong>
                    <span>Cliente: {factura.clienteNombre}</span>
                    <span>Fecha: {factura.fecha}</span>
                    <span>
                      Total: <strong>{formatoCordobas(factura.total)}</strong>
                    </span>
                  </div>
                </div>

                <div className="record-actions">
                  <button type="button" onClick={() => verFactura(factura)}>
                    👁️ Ver factura
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default Historial;
