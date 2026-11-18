import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";

import "@/styles/base.css";
import "@/styles/components/buttons.css";
import "@/styles/components/tables.css";
import "@/styles/components/cart-buttons.css";

import App from "@/App.jsx";
import { inicializarClientes } from "@/admin/data/clientsStore";

// Datos locales de clientes (idempotente: no duplica ni sobrescribe lo existente).
try {
  inicializarClientes();
} catch (error) {
  console.warn("No se pudieron inicializar los datos locales:", error);
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {" "}
    <App />{" "}
  </StrictMode>,
);
