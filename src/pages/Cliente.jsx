import { useEffect, useState } from "react";

import Header from "../components/Header";
import Modal from "../components/Modal";
import {
  listarClientes,
  crearCliente,
  editarCliente,
  borrarCliente,
} from "../services/data";

const FORMULARIO_VACIO = {
  nombre: "",
  direccion: "",
  telefono: "",
  identificacion: "",
};

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [clienteEditando, setClienteEditando] = useState(null);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);

  useEffect(() => {
    let vigente = true;

    async function cargarClientes() {
      try {
        const datos = await listarClientes();
        if (vigente) setClientes(datos);
      } catch (error) {
        console.error("Error cargando clientes:", error);
        alert("No se pudieron cargar los clientes.");
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarClientes();

    return () => {
      vigente = false;
    };
  }, []);

  const cambiarCampo = (campo, valor) => {
    setFormulario((actual) => ({ ...actual, [campo]: valor }));
  };

  const nuevoCliente = () => {
    setClienteEditando(null);
    setFormulario(FORMULARIO_VACIO);
    setMostrarFormulario(true);
  };

  const seleccionarClienteEditar = (cliente) => {
    setClienteEditando(cliente);
    setFormulario({
      nombre: cliente.nombre,
      direccion: cliente.direccion,
      telefono: cliente.telefono,
      identificacion: cliente.identificacion,
    });
    setMostrarFormulario(true);
  };

  const guardarCliente = async () => {
    if (!formulario.nombre.trim()) {
      alert("El nombre del cliente es obligatorio.");
      return;
    }

    const datos = {
      nombre: formulario.nombre.trim(),
      direccion: formulario.direccion.trim(),
      telefono: formulario.telefono.trim(),
      identificacion: formulario.identificacion.trim(),
      activo: clienteEditando ? clienteEditando.activo : true,
    };

    setGuardando(true);

    try {
      if (clienteEditando) {
        await editarCliente(clienteEditando.id, datos);

        setClientes((actuales) =>
          actuales.map((cliente) =>
            cliente.id === clienteEditando.id
              ? { ...cliente, ...datos }
              : cliente
          )
        );
      } else {
        const creado = await crearCliente(datos);
        setClientes((actuales) => [...actuales, creado]);
      }

      setMostrarFormulario(false);
    } catch (error) {
      console.error("Error guardando cliente:", error);
      alert("No se pudo guardar el cliente.");
    } finally {
      setGuardando(false);
    }
  };

  const eliminarCliente = async (id) => {
    const confirmar = window.confirm(
      "¿Seguro que deseas eliminar este cliente?\n" +
        "Sus facturas anteriores se conservarán en el historial."
    );

    if (!confirmar) {
      return;
    }

    try {
      await borrarCliente(id);
      setClientes((actuales) =>
        actuales.filter((cliente) => cliente.id !== id)
      );
    } catch (error) {
      console.error("Error eliminando cliente:", error);
      alert("No se pudo eliminar el cliente.");
    }
  };

  const texto = busqueda.trim().toLowerCase();

  const clientesFiltrados = clientes.filter(
    (cliente) =>
      cliente.nombre.toLowerCase().includes(texto) ||
      cliente.telefono.toLowerCase().includes(texto)
  );

  return (
    <div className="page">
      <Header
        titulo="Clientes"
        subtitulo="Administración de clientes"
        volverA={-1}
      />

      <main className="page-content">
        <div className="search-box">
          <input
            type="search"
            placeholder="Buscar cliente..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="new-record-button"
          onClick={nuevoCliente}
        >
          + Nuevo cliente
        </button>

        <section className="records-list">
          {cargando ? (
            <p className="loading-text">Cargando clientes...</p>
          ) : clientesFiltrados.length === 0 ? (
            <div className="empty-records">No se encontraron clientes.</div>
          ) : (
            clientesFiltrados.map((cliente) => (
              <article className="record-card" key={cliente.id}>
                <div className="record-main">
                  <div className="record-icon">👤</div>

                  <div className="record-info">
                    <strong>{cliente.nombre}</strong>
                    {cliente.direccion && <span>📍 {cliente.direccion}</span>}
                    {cliente.telefono && <span>☎ {cliente.telefono}</span>}
                    {cliente.identificacion && (
                      <span>RUC / ID: {cliente.identificacion}</span>
                    )}
                  </div>
                </div>

                <div className="record-actions">
                  <button
                    type="button"
                    onClick={() => seleccionarClienteEditar(cliente)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => eliminarCliente(cliente.id)}
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </main>

      {mostrarFormulario && (
        <Modal
          titulo={clienteEditando ? "Editar cliente" : "Nuevo cliente"}
          onCerrar={() => setMostrarFormulario(false)}
          acciones={
            <>
              <button
                type="button"
                className="cancel-button"
                onClick={() => setMostrarFormulario(false)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="save-button"
                onClick={guardarCliente}
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Guardar"}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label htmlFor="cliente-nombre">Nombre *</label>
            <input
              id="cliente-nombre"
              type="text"
              value={formulario.nombre}
              onChange={(e) => cambiarCampo("nombre", e.target.value)}
              placeholder="Nombre del cliente"
            />
          </div>

          <div className="form-group">
            <label htmlFor="cliente-direccion">Dirección</label>
            <input
              id="cliente-direccion"
              type="text"
              value={formulario.direccion}
              onChange={(e) => cambiarCampo("direccion", e.target.value)}
              placeholder="Dirección"
            />
          </div>

          <div className="form-group">
            <label htmlFor="cliente-telefono">Teléfono</label>
            <input
              id="cliente-telefono"
              type="tel"
              value={formulario.telefono}
              onChange={(e) => cambiarCampo("telefono", e.target.value)}
              placeholder="8888-8888"
            />
          </div>

          <div className="form-group">
            <label htmlFor="cliente-identificacion">RUC / Identificación</label>
            <input
              id="cliente-identificacion"
              type="text"
              value={formulario.identificacion}
              onChange={(e) => cambiarCampo("identificacion", e.target.value)}
              placeholder="Opcional"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}

export default Clientes;
