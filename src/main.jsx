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
import { inicializarUsuarios } from "@/admin/data/usersStore";
import { inicializarClientes } from "@/admin/data/clientsStore";

// Datos de demostración del módulo administrativo (idempotente: no duplica
// ni sobrescribe lo que ya exista en localStorage).
try {
  inicializarUsuarios();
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
