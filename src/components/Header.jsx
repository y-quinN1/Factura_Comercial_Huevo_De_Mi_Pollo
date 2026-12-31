import { useNavigate } from "react-router-dom";

// Encabezado común de las páginas internas.
// volverA: ruta o número (-1) a donde regresa el botón "←".
function Header({ titulo, subtitulo, volverA }) {
  const navigate = useNavigate();

  function manejarVolver() {
    if (volverA === -1 && !(window.history.state?.idx > 0)) {
      navigate("/");
      return;
    }

    navigate(volverA);
  }

  return (
    <header className="page-header">
      {volverA !== undefined && (
        <button
          type="button"
          className="back-button"
          aria-label="Volver"
          onClick={manejarVolver}
        >
          ←
        </button>
      )}

      <div>
        <h1>{titulo}</h1>
        {subtitulo && <span>{subtitulo}</span>}
      </div>
    </header>
  );
}

export default Header;
