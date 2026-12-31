import { useEffect, useState } from "react";

import Header from "../components/Header";
import Modal from "../components/Modal";
import {
  listarProductos,
  crearProducto,
  editarProducto,
  borrarProducto,
} from "../services/data";
import { formatoCordobas } from "../utils/formatCurrency";

const UNIDADES = ["Unidad", "Docena", "Caja", "Kg", "Litro", "Metro", "Otro"];

const FORMULARIO_VACIO = {
  nombre: "",
  descripcion: "",
  precio: "",
  unidad: "Unidad",
  activo: true,
};

function Productos() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);

  useEffect(() => {
    let vigente = true;

    async function cargarProductos() {
      try {
        const datos = await listarProductos();
        if (vigente) setProductos(datos);
      } catch (error) {
        console.error("Error cargando productos:", error);
        alert("No se pudieron cargar los productos.");
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarProductos();

    return () => {
      vigente = false;
    };
  }, []);

  const cambiarCampo = (campo, valor) => {
    setFormulario((actual) => ({ ...actual, [campo]: valor }));
  };

  const nuevoProducto = () => {
    setProductoEditando(null);
    setFormulario(FORMULARIO_VACIO);
    setMostrarFormulario(true);
  };

  const seleccionarProductoEditar = (producto) => {
    setProductoEditando(producto);
    setFormulario({
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: producto.precio,
      unidad: producto.unidad,
      activo: producto.activo,
    });
    setMostrarFormulario(true);
  };

  const guardarProducto = async () => {
    if (!formulario.nombre.trim()) {
      alert("El nombre del producto es obligatorio.");
      return;
    }

    const precio = Number(formulario.precio);

    if (formulario.precio === "" || !Number.isFinite(precio) || precio < 0) {
      alert("Introduce un precio válido.");
      return;
    }

    const datos = {
      nombre: formulario.nombre.trim(),
      descripcion: formulario.descripcion.trim(),
      precio,
      unidad: formulario.unidad,
      activo: formulario.activo,
    };

    setGuardando(true);

    try {
      if (productoEditando) {
        await editarProducto(productoEditando.id, datos);

        setProductos((actuales) =>
          actuales.map((producto) =>
            producto.id === productoEditando.id
              ? { ...producto, ...datos }
              : producto
          )
        );
      } else {
        const creado = await crearProducto(datos);
        setProductos((actuales) => [...actuales, creado]);
      }

      setMostrarFormulario(false);
    } catch (error) {
      console.error("Error guardando producto:", error);
      alert("No se pudo guardar el producto.");
    } finally {
      setGuardando(false);
    }
  };

  const eliminarProducto = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este producto?")) {
      return;
    }

    try {
      await borrarProducto(id);
      setProductos((actuales) =>
        actuales.filter((producto) => producto.id !== id)
      );
    } catch (error) {
      console.error("Error eliminando producto:", error);
      alert("No se pudo eliminar el producto.");
    }
  };

  const cambiarEstado = async (producto) => {
    const actualizado = { ...producto, activo: !producto.activo };

    try {
      await editarProducto(producto.id, actualizado);
      setProductos((actuales) =>
        actuales.map((item) => (item.id === producto.id ? actualizado : item))
      );
    } catch (error) {
      console.error("Error cambiando estado del producto:", error);
      alert("No se pudo cambiar el estado del producto.");
    }
  };

  const texto = busqueda.trim().toLowerCase();

  const productosFiltrados = productos.filter(
    (producto) =>
      producto.nombre.toLowerCase().includes(texto) ||
      producto.descripcion.toLowerCase().includes(texto)
  );

  return (
    <div className="page">
      <Header
        titulo="Productos"
        subtitulo="Administración de productos"
        volverA="/"
      />

      <main className="page-content">
        <div className="search-box">
          <input
            type="search"
            placeholder="Buscar producto..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="new-record-button"
          onClick={nuevoProducto}
        >
          + Nuevo producto
        </button>

        <section className="records-list">
          {cargando ? (
            <p className="loading-text">Cargando productos...</p>
          ) : productosFiltrados.length === 0 ? (
            <div className="empty-records">No se encontraron productos.</div>
          ) : (
            productosFiltrados.map((producto) => (
              <article className="record-card" key={producto.id}>
                <div className="record-main">
                  <div className="record-icon">📦</div>

                  <div className="record-info">
                    <strong>{producto.nombre}</strong>

                    <span>
                      {formatoCordobas(producto.precio)} · {producto.unidad}
                    </span>

                    {producto.descripcion && (
                      <span>{producto.descripcion}</span>
                    )}

                    <span
                      className={
                        producto.activo ? "status-active" : "status-inactive"
                      }
                    >
                      {producto.activo ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                </div>

                <div className="record-actions">
                  <button
                    type="button"
                    onClick={() => seleccionarProductoEditar(producto)}
                  >
                    Editar
                  </button>

                  <button type="button" onClick={() => cambiarEstado(producto)}>
                    {producto.activo ? "Desactivar" : "Activar"}
                  </button>

                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => eliminarProducto(producto.id)}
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
          titulo={productoEditando ? "Editar producto" : "Nuevo producto"}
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
                onClick={guardarProducto}
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Guardar"}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label htmlFor="producto-nombre">Nombre *</label>
            <input
              id="producto-nombre"
              type="text"
              value={formulario.nombre}
              onChange={(e) => cambiarCampo("nombre", e.target.value)}
              placeholder="Nombre del producto"
            />
          </div>

          <div className="form-group">
            <label htmlFor="producto-descripcion">Descripción</label>
            <textarea
              id="producto-descripcion"
              value={formulario.descripcion}
              onChange={(e) => cambiarCampo("descripcion", e.target.value)}
              placeholder="Descripción opcional"
              rows="3"
            />
          </div>

          <div className="form-group">
            <label htmlFor="producto-precio">Precio *</label>
            <input
              id="producto-precio"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={formulario.precio}
              onChange={(e) => cambiarCampo("precio", e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="form-group">
            <label htmlFor="producto-unidad">Unidad</label>
            <select
              id="producto-unidad"
              value={formulario.unidad}
              onChange={(e) => cambiarCampo("unidad", e.target.value)}
            >
              {UNIDADES.map((unidad) => (
                <option key={unidad} value={unidad}>
                  {unidad}
                </option>
              ))}
            </select>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={formulario.activo}
              onChange={(e) => cambiarCampo("activo", e.target.checked)}
            />
            Producto activo
          </label>
        </Modal>
      )}
    </div>
  );
}

export default Productos;
