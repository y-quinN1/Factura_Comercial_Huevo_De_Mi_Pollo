import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App.jsx";
import { inicializarBaseDatos } from "./services/database";

import "./style/variables.css";
import "./index.css";
import "./style/layout.css";
import "./style/factura.css";

const raiz = document.getElementById("root");

function mostrarErrorInicio() {
  raiz.textContent = "";

  const contenedor = document.createElement("div");
  contenedor.className = "startup-error";

  const titulo = document.createElement("h2");
  titulo.textContent = "Error al iniciar la aplicación";

  const detalle = document.createElement("p");
  detalle.textContent = "No se pudo inicializar el almacenamiento local.";

  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = "Reintentar";
  boton.addEventListener("click", () => window.location.reload());

  contenedor.append(titulo, detalle, boton);
  raiz.appendChild(contenedor);
}

async function iniciarAplicacion() {
  try {
    await inicializarBaseDatos();

    createRoot(raiz).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  } catch (error) {
    console.error("No se pudo iniciar la base de datos:", error);
    mostrarErrorInicio();
  }
}

iniciarAplicacion();
