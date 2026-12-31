import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { obtenerConfiguracionApp } from "../services/data";

function Inicio() {
  const navigate = useNavigate();
  const [nombreNegocio, setNombreNegocio] = useState("El Huevo de mi Pollo");

  useEffect(() => {
    let vigente = true;

    obtenerConfiguracionApp()
      .then((datos) => {
        if (vigente && datos?.nombreNegocio?.trim()) {
          setNombreNegocio(datos.nombreNegocio.trim());
        }
      })
      .catch(() => {});

    return () => {
      vigente = false;
    };
  }, []);

  return (
    <div className="app-container">
      <header className="app-header">
        <div>
          <h1>Factura El Huevo de mi Pollo</h1>
          <p>Sistema de facturación</p>
        </div>
      </header>

      <main className="home-content">
        <section className="welcome-section">
          <h2>Bienvenido</h2>

          <p>
            Administra tus facturas, clientes y productos desde un solo lugar.
          </p>
        </section>

        <section className="main-actions">
          <button
            type="button"
            className="main-action primary"
            onClick={() => navigate("/facturas/nueva")}
          >
            <span className="action-icon">🧾</span>

            <span className="action-text">
              <strong>Nueva factura</strong>
              <small>Crear una nueva factura</small>
            </span>

            <span className="arrow">›</span>
          </button>

          <button
            type="button"
            className="main-action"
            onClick={() => navigate("/historial")}
          >
            <span className="action-icon">📋</span>

            <span className="action-text">
              <strong>Historial</strong>
              <small>Consultar facturas anteriores</small>
            </span>

            <span className="arrow">›</span>
          </button>

          <button
            type="button"
            className="main-action"
            onClick={() => navigate("/clientes")}
          >
            <span className="action-icon">👤</span>

            <span className="action-text">
              <strong>Clientes</strong>
              <small>Administrar clientes</small>
            </span>

            <span className="arrow">›</span>
          </button>

          <button
            type="button"
            className="main-action"
            onClick={() => navigate("/productos")}
          >
            <span className="action-icon">📦</span>

            <span className="action-text">
              <strong>Productos</strong>
              <small>Administrar productos</small>
            </span>

            <span className="arrow">›</span>
          </button>

          <button
            type="button"
            className="main-action"
            onClick={() => navigate("/configuracion")}
          >
            <span className="action-icon">⚙️</span>

            <span className="action-text">
              <strong>Configuración</strong>
              <small>Empresa, seguridad y sistema</small>
            </span>

            <span className="arrow">›</span>
          </button>
        </section>
      </main>

      <footer className="app-footer">
        <span>{nombreNegocio}</span>
        <span>v1.0.0</span>
      </footer>
    </div>
  );
}

export default Inicio;
