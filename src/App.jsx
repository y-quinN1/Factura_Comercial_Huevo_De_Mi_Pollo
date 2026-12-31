import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Inicio from "./pages/Inicio";
import NuevaFactura from "./pages/NuevaFactura";
import Historial from "./pages/Historial";
import Clientes from "./pages/Cliente";
import Productos from "./pages/Producto";
import Configuracion from "./pages/Configuracion";
import RevisionFactura from "./pages/RevisionFactura";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/facturas/nueva" element={<NuevaFactura />} />
        <Route path="/facturas/revision" element={<RevisionFactura />} />
        <Route path="/historial" element={<Historial />} />
        <Route path="/clientes" element={<Clientes />} />
        <Route path="/productos" element={<Productos />} />
        <Route path="/configuracion" element={<Configuracion />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
