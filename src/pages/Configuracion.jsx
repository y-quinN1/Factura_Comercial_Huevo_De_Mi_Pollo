import { useEffect, useState } from "react";

import Header from "../components/Header";
import {
  obtenerConfiguracionApp,
  guardarConfiguracionApp,
  existeNumeroFactura,
} from "../services/data";
import { formatearNumeroFactura } from "../utils/facturaNumber";

const CONFIGURACION_VACIA = {
  nombreNegocio: "",
  propietario: "",
  direccion: "",
  telefono: "",
  correo: "",
  ruc: "",
  siguienteNumeroFactura: "",
};

const CAMPOS_NEGOCIO = [
  { name: "nombreNegocio", label: "Nombre del negocio", required: true },
  { name: "propietario", label: "Propietario" },
  { name: "direccion", label: "Dirección" },
  { name: "telefono", label: "Teléfono", type: "tel" },
  { name: "correo", label: "Correo electrónico", type: "email" },
  { name: "ruc", label: "RUC" },
];

function Configuracion() {
  const [configuracion, setConfiguracion] = useState(CONFIGURACION_VACIA);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState({ texto: "", error: false });

  useEffect(() => {
    let vigente = true;

    async function cargarConfiguracion() {
      try {
        const datos = await obtenerConfiguracionApp();
        if (vigente) setConfiguracion({ ...CONFIGURACION_VACIA, ...datos });
      } catch (error) {
        console.error("Error cargando configuración:", error);
        alert("No se pudo cargar la configuración.");
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarConfiguracion();

    return () => {
      vigente = false;
    };
  }, []);

  function cambiarCampo(e) {
    const { name, value } = e.target;

    setConfiguracion((actual) => ({ ...actual, [name]: value }));
    setMensaje({ texto: "", error: false });
  }

  async function guardarCambios(e) {
    e.preventDefault();

    const numero = Number(configuracion.siguienteNumeroFactura);

    if (!Number.isInteger(numero) || numero < 1) {
      setMensaje({
        texto: "El número de factura debe ser un número entero mayor que 0.",
        error: true,
      });
      return;
    }

    setGuardando(true);

    try {
      // Evita configurar un número que ya fue usado por otra factura.
      if (await existeNumeroFactura(numero)) {
        setMensaje({
          texto: `La factura Nº ${formatearNumeroFactura(numero)} ya existe. Usa un número mayor.`,
          error: true,
        });
        return;
      }

      await guardarConfiguracionApp({
        ...configuracion,
        nombreNegocio: configuracion.nombreNegocio.trim(),
        siguienteNumeroFactura: numero,
      });

      setMensaje({ texto: "Configuración guardada correctamente.", error: false });
    } catch (error) {
      console.error("Error guardando configuración:", error);
      setMensaje({ texto: "No se pudo guardar la configuración.", error: true });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="page">
      <Header
        titulo="Configuración"
        subtitulo="Datos que aparecerán en tus facturas"
        volverA="/"
      />

      <main className="page-content">
        {cargando ? (
          <p className="loading-text">Cargando configuración...</p>
        ) : (
          <form onSubmit={guardarCambios}>
            <section className="invoice-card">
              <h2>Datos del negocio</h2>
              <p>Estos datos aparecerán en el encabezado de la factura.</p>

              <div className="form-grid">
                {CAMPOS_NEGOCIO.map((campo) => (
                  <div className="form-group" key={campo.name}>
                    <label htmlFor={`config-${campo.name}`}>
                      {campo.label}
                      {campo.required && " *"}
                    </label>

                    <input
                      id={`config-${campo.name}`}
                      type={campo.type ?? "text"}
                      name={campo.name}
                      value={configuracion[campo.name] ?? ""}
                      onChange={cambiarCampo}
                      required={campo.required}
                    />
                  </div>
                ))}
              </div>
            </section>

            <section className="invoice-card">
              <h2>Facturación</h2>
              <p>Configura el próximo número que utilizará la aplicación.</p>

              <div className="form-group">
                <label htmlFor="config-numero">Próximo número de factura</label>

                <input
                  id="config-numero"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  name="siguienteNumeroFactura"
                  value={configuracion.siguienteNumeroFactura ?? ""}
                  onChange={cambiarCampo}
                  required
                />
              </div>

              <small>
                Ejemplo: si colocas 1, la próxima factura será la número 0001.
              </small>
            </section>

            <section className="invoice-card">
              <h2>Seguridad</h2>
              <p>
                El PIN y el bloqueo de la aplicación se implementarán en la
                siguiente etapa.
              </p>

              <button type="button" className="secondary-button" disabled>
                Configurar PIN próximamente
              </button>
            </section>

            <button
              type="submit"
              className="primary-button"
              disabled={guardando}
            >
              {guardando ? "Guardando..." : "Guardar configuración"}
            </button>

            {mensaje.texto && (
              <p
                className={`form-message${mensaje.error ? " error" : ""}`}
                role="status"
              >
                {mensaje.texto}
              </p>
            )}
          </form>
        )}
      </main>
    </div>
  );
}

export default Configuracion;
