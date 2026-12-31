// Ventana modal reutilizable (formularios de clientes y productos).
function Modal({ titulo, onCerrar, children, acciones }) {
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header">
          <h2>{titulo}</h2>

          <button type="button" aria-label="Cerrar" onClick={onCerrar}>
            ×
          </button>
        </div>

        <div className="modal-body">{children}</div>

        {acciones && <div className="modal-footer">{acciones}</div>}
      </div>
    </div>
  );
}

export default Modal;
