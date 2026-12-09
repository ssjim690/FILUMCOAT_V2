import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

// prettier-ignore
import { Bell, BoxSeam, Cart3, People, HouseDoor, Gear, Search, BoxArrowRight, List, ArrowUpRight, ThreeDots, PlusLg, Calendar3, CheckCircle, ClockHistory, ExclamationTriangle, X, Tools, Box, CreditCard } from "react-bootstrap-icons";

import { cerrarSesion as cerrarSesionAdmin, obtenerSesion, obtenerIniciales } from "@/admin/auth/session";
import { ROLES_LABELS } from "@/admin/auth/roles";
import { tienePermisoVer } from "@/admin/auth/permissions";
import Servicios from "@/admin/modules/Services/Services.jsx";
import "./AdminDashboard.css";

import Clients from "@/admin/modules/Clients/Clients";
import Users from "@/admin/modules/Users/Users";
import Products from "@/admin/modules/Products/Products";
import Variants from "@/admin/modules/Variants/Variants";

import { Key } from "react-bootstrap-icons";
import Accesses from "@/admin/modules/Accesses/Accesses";
import Requests from "@/admin/modules/Requests/Requests";
import { usePendingRequests } from "@/admin/modules/Requests/usePendingRequests";
import Orders from "@/admin/modules/Orders/Orders";
import ServiceOrders from "@/admin/modules/ServiceOrders/ServiceOrders";

import PaymentTypes from "@/admin/modules/PaymentTypes/PaymentTypes";
import Pagos from "@/admin/modules/Pagos/Pagos";

const secciones = [
  { id: "dashboard", modulo: "dashboard", label: "Dashboard", icon: HouseDoor },
  { id: "clientes", modulo: "clientes", label: "Clientes", icon: People },
  // id en inglés; "modulo" se queda como "solicitudes" porque así viene en los permisos de la sesión.
  { id: "requests", modulo: "solicitudes", label: "Solicitudes", icon: Search },
  { id: "pedidos", modulo: "pedidos", label: "Pedidos", icon: Cart3 },
  { id: "productos", modulo: "productos", label: "Productos", icon: Box },

  { id: "variantes", modulo: "variantes", label: "Variantes", icon: BoxSeam },

  { id: "inventario", modulo: "inventario", label: "Inventario", icon: BoxSeam },
  { id: "servicios", modulo: "servicios", label: "Servicios", icon: Tools },
  { id: "ordenes", modulo: "ordenes", label: "Órdenes de servicio", icon: Calendar3 },
  { id: "usuarios", modulo: "usuarios", label: "Usuarios", icon: People },
  { id: "remisiones", modulo: "remisiones", label: "Remisiones", icon: ArrowUpRight },
  { id: "accesos", modulo: "accesos", label: "Accesos", icon: Key },

  { id: "pagos", modulo: "pagos", label: "Pagos", icon: CreditCard },
  { id: "tipos-pago", modulo: "tipos_pago", label: "Tipos de pago", icon: CreditCard },
];

const titulos = {
  dashboard: ["Resumen general", "Esto es lo que está pasando hoy en Filumcoat."],
  clientes: ["Clientes", "Consulta y administra los clientes registrados en FILUMCOAT."],
  requests: ["Solicitudes", "Revisa las solicitudes de pedido que envían los clientes y decide si se aceptan."],
  pedidos: ["Pedidos", "Revisa el estado de los pedidos de tus clientes."],
  productos: ["Productos", "Consulta y administra el catálogo de productos."],

  variantes: ["Variantes", "Consulta y administra las variantes de tus productos."],

  inventario: ["Inventario", "Consulta y organiza tus productos y existencias."],
  servicios: ["Servicios", "Consulta y organiza los servicios de Filumcoat."],
  ordenes: ["Órdenes de servicio", "Controla las órdenes de servicio y su avance operativo."],
  usuarios: ["Usuarios", "Administra los usuarios del panel y su acceso al sistema."],
  remisiones: ["Remisiones", "Gestiona las remisiones y sus movimientos asociados."],
  accesos: ["Accesos al catálogo", "Códigos de acceso al catálogo web de cada cliente."],

  pagos: ["Pagos", "Consulta y administra los pagos y abonos realizados a los pedidos."],
  "tipos-pago": ["Tipos de pago", "Consulta y administra los métodos de pago disponibles en FILUMCOAT."],
};

export default function AdminDashboard() {
  const sesion = obtenerSesion();
  const { pendientes, sinLeer } = usePendingRequests();

  const seccionesPermitidas = secciones.filter(({ modulo }) => tienePermisoVer(sesion?.permisos, modulo));

  const navigate = useNavigate();
  const [seccionActiva, setSeccionActiva] = useState(() => seccionesPermitidas[0]?.id ?? "dashboard");
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [aviso, setAviso] = useState("");

  const [modalNuevoClienteAbierto, setModalNuevoClienteAbierto] = useState(false);
  const [modalNuevoProductoAbierto, setModalNuevoProductoAbierto] = useState(false);
  const [modalNuevaVarianteAbierto, setModalNuevaVarianteAbierto] = useState(false);

  const [modalNuevoTipoPagoAbierto, setModalNuevoTipoPagoAbierto] = useState(false);

  const [modalGenerarAccesoAbierto, setModalGenerarAccesoAbierto] = useState(false);

  const [modalNuevoPedidoAbierto, setModalNuevoPedidoAbierto] = useState(false);

  const [modalNuevaOrdenAbierto, setModalNuevaOrdenAbierto] = useState(false);
  
  const [modalNuevoPagoAbierto, setModalNuevoPagoAbierto] = useState(false);

  const nombreUsuario = sesion?.nombre ?? "Usuario";
  const inicialesUsuario = obtenerIniciales(sesion?.nombre);
  const rolUsuario = ROLES_LABELS[sesion?.rol] ?? "Sin rol";

  const [titulo, subtitulo] = titulos[seccionActiva];

  function cerrarSesion() {
    cerrarSesionAdmin();
    navigate("/admin/login", { replace: true });
  }

  function seleccionarSeccion(id) {
    const seccionSolicitada = secciones.find((seccion) => seccion.id === id);

    if (!seccionSolicitada || !tienePermisoVer(sesion?.permisos, seccionSolicitada.modulo)) {
      setAviso("No tienes permiso para acceder a esta sección.");
      return;
    }

    setSeccionActiva(id);
    setMenuMovilAbierto(false);
    setAviso("");
  }

  function mostrarAviso(mensaje) {
    const esAvisoProximamente = /próximamente|API|backend/i.test(mensaje);

    if (esAvisoProximamente) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "info",
        title: mensaje,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      return;
    }

    setAviso(mensaje);
  }

  // exportar excel
  const [exportarExcel, setExportarExcel] = useState(null);
  const [exportarPDF, setExportarPDF] = useState(null);

  const [modalNuevoUsuarioAbierto, setModalNuevoUsuarioAbierto] = useState(false);

  return (
    <div className="admin-dashboard">
      {menuMovilAbierto && <button className="admin-sidebar-backdrop" aria-label="Cerrar menú" onClick={() => setMenuMovilAbierto(false)} />}

      <aside className={`admin-sidebar ${menuMovilAbierto ? "is-open" : ""}`} aria-label="Navegación administrativa">
        <div className="admin-brand">
          <div className="admin-brand__mark">F</div>
          <div>
            <strong>FILUMCOAT</strong>
            <span>Administración</span>
          </div>
          <button className="admin-icon-button admin-sidebar__close d-lg-none" onClick={() => setMenuMovilAbierto(false)} aria-label="Cerrar menú">
            <X />
          </button>
        </div>

        <div className="admin-sidebar__label">MENÚ PRINCIPAL</div>
        <nav className="admin-nav">
          {seccionesPermitidas.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`admin-nav__item ${seccionActiva === id ? "is-active" : ""}`}
              onClick={() => seleccionarSeccion(id)}
              aria-current={seccionActiva === id ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar__bottom">
          <div className="admin-profile">
            <div className="admin-profile__avatar">{inicialesUsuario}</div>

            <div className="admin-profile__details">
              <strong>{nombreUsuario}</strong>
              <span>{rolUsuario}</span>
            </div>

            <button className="admin-icon-button" type="button" onClick={cerrarSesion} aria-label="Cerrar sesión">
              <BoxArrowRight />
            </button>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <button className="admin-icon-button d-lg-none" onClick={() => setMenuMovilAbierto(true)} aria-label="Abrir menú">
            <List />
          </button>
          <div className="admin-breadcrumb">
            <span>Filumcoat</span>
            <span>/</span>
            <strong>{titulos[seccionActiva][0]}</strong>
          </div>
          <div className="admin-topbar__actions">
            <button
              className="admin-icon-button admin-notification"
              type="button"
              onClick={() => seleccionarSeccion("requests")}
              aria-label={`Notificaciones: ${pendientes} solicitudes pendientes`}
              title={pendientes > 0 ? `${pendientes} solicitud(es) pendiente(s)` : "Sin solicitudes pendientes"}
            >
              <Bell />
              {sinLeer > 0 && <i />}
            </button>
            <div className="admin-topbar__avatar" aria-label={nombreUsuario}>
              {inicialesUsuario}
            </div>
          </div>
        </header>

        <div className="admin-content">
          {aviso && (
            <div className="alert alert-info d-flex justify-content-between align-items-center" role="status">
              {aviso}
              <button className="btn-close ms-3" aria-label="Cerrar aviso" onClick={() => setAviso("")} />
            </div>
          )}

          <div className="admin-page-heading">
            <div>
              <p className="admin-eyebrow">ESPACIO DE TRABAJO</p>
              <h1>{titulo}</h1>
              <p>{subtitulo}</p>
            </div>

            {seccionActiva === "clientes" ? (
              <div className="d-flex gap-2">
                <div className="dropdown">
                  <button type="button" className="btn btn-secondary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
                    <i className="bi bi-download me-2"></i>
                    Exportar
                  </button>

                  <ul className="dropdown-menu dropdown-menu-end">
                    <li>
                      <button className="dropdown-item" onClick={() => exportarExcel?.()}>
                        <i className="bi bi-file-earmark-excel me-2"></i>
                        Exportar a Excel
                      </button>
                    </li>

                    <li>
                      <button className="dropdown-item" onClick={() => exportarPDF?.()}>
                        <i className="bi bi-file-earmark-pdf me-2"></i>
                        Exportar a PDF
                      </button>
                    </li>
                  </ul>
                </div>

                <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalNuevoClienteAbierto(true)}>
                  <PlusLg className="me-2" />
                  Nuevo cliente
                </button>
              </div>
            ) : seccionActiva === "productos" ? (
              <div className="d-flex gap-2">
                {/* Menú de exportación */}
                <div className="dropdown">
                  <button type="button" className="btn btn-outline-secondary dropdown-toggle admin-export-action" data-bs-toggle="dropdown" aria-expanded="false">
                    <i className="bi bi-download me-2"></i>
                    Exportar
                  </button>

                  <ul className="dropdown-menu dropdown-menu-end">
                    <li>
                      <button type="button" className="dropdown-item" onClick={() => exportarExcel?.()}>
                        <i className="bi bi-file-earmark-excel me-2"></i>
                        Exportar a Excel
                      </button>
                    </li>

                    <li>
                      <button type="button" className="dropdown-item" onClick={() => exportarPDF?.()}>
                        <i className="bi bi-file-earmark-pdf me-2"></i>
                        Exportar a PDF
                      </button>
                    </li>
                  </ul>
                </div>

                {/* Nuevo producto */}
                <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalNuevoProductoAbierto(true)}>
                  <PlusLg className="me-2" />
                  Nuevo producto
                </button>
              </div>
            ) : seccionActiva === "variantes" ? (
              <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalNuevaVarianteAbierto(true)}>
                <PlusLg className="me-2" />
                Nueva variante
              </button>
            ) : seccionActiva === "usuarios" ? (
              <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalNuevoUsuarioAbierto(true)}>
                <PlusLg className="me-2" />
                Nuevo usuario
              </button>
            ) : seccionActiva === "accesos" ? (
              <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalGenerarAccesoAbierto(true)}>
                <PlusLg className="me-2" />
                Generar acceso
              </button>
            ) : seccionActiva === "pedidos" ? (
              <div className="d-flex gap-2">
                <div className="dropdown">
                  <button type="button" className="btn btn-outline-secondary dropdown-toggle admin-export-action" data-bs-toggle="dropdown" aria-expanded="false">
                    <i className="bi bi-download me-2"></i>Exportar
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end">
                    <li>
                      <button type="button" className="dropdown-item" onClick={() => exportarExcel?.()}>
                        <i className="bi bi-file-earmark-excel me-2"></i>Exportar a Excel
                      </button>
                    </li>
                    <li>
                      <button type="button" className="dropdown-item" onClick={() => exportarPDF?.()}>
                        <i className="bi bi-file-earmark-pdf me-2"></i>Exportar a PDF
                      </button>
                    </li>
                  </ul>
                </div>
                <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalNuevoPedidoAbierto(true)}>
                  <PlusLg className="me-2" />
                  Nuevo pedido
                </button>
              </div>
            ) : seccionActiva === "requests" ? null : seccionActiva === "ordenes" ? (
              <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalNuevaOrdenAbierto(true)}>
                <PlusLg className="me-2" />
                Registrar orden
              </button>
            ) : seccionActiva === "tipos-pago" ? (
              <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalNuevoTipoPagoAbierto(true)}>
                <PlusLg className="me-2" />
                Nuevo tipo de pago
              </button>
            ) : seccionActiva === "servicios" ? (
              <button type="button" className="btn btn-primary admin-primary-action" onClick={() => {}}>
                <PlusLg className="me-2" />
                Nueva acción
              </button>
            ) : seccionActiva === "pagos" ? (
              <div className="d-flex gap-2">
                <div className="dropdown">
                  <button type="button" className="btn btn-outline-secondary dropdown-toggle admin-export-action" data-bs-toggle="dropdown">
                    <i className="bi bi-download me-2"></i>
                    Exportar
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end">
                    <li>
                      <button type="button" className="dropdown-item" onClick={() => exportarExcel?.()}>
                        <i className="bi bi-file-earmark-excel me-2"></i>
                        Exportar a Excel
                      </button>
                    </li>
                    <li>
                      <button type="button" className="dropdown-item" onClick={() => exportarPDF?.()}>
                        <i className="bi bi-file-earmark-pdf me-2"></i>
                        Exportar a PDF
                      </button>
                    </li>
                  </ul>
                </div>

                <button type="button" className="btn btn-primary admin-primary-action" onClick={() => setModalNuevoPagoAbierto(true)}>
                  <PlusLg className="me-2" />
                  Registrar pago
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-primary admin-primary-action" onClick={() => mostrarAviso("Esta acción estará disponible próximamente.")}>
                <PlusLg className="me-2" />
                Nueva acción
              </button>
            )}
          </div>

          {seccionActiva === "dashboard" && (
            <>
              <div className="admin-welcome-banner">
                <div>
                  <h2>
                    ¡Hola, {nombreUsuario}! Bienvenido a tu panel de {rolUsuario.toLowerCase()}.
                  </h2>
                  <p>Administra la operación de Filumcoat desde un solo lugar.</p>
                </div>
                <div className="admin-welcome-banner__graphic" aria-hidden="true">
                  <BoxSeam />
                </div>
              </div>
            </>
          )}

          {seccionActiva === "pedidos" && (
            <Orders
              modalNuevoAbierto={modalNuevoPedidoAbierto}
              cerrarModalNuevo={() => setModalNuevoPedidoAbierto(false)}
              onExportarExcel={setExportarExcel}
              onExportarPDF={setExportarPDF}
            />
          )}

          {seccionActiva === "tipos-pago" && <PaymentTypes modalNuevoAbierto={modalNuevoTipoPagoAbierto} cerrarModalNuevo={() => setModalNuevoTipoPagoAbierto(false)} />}

          {seccionActiva === "pagos" && (
            <Pagos
              modalNuevoAbierto={modalNuevoPagoAbierto}
              cerrarModalNuevo={() => setModalNuevoPagoAbierto(false)}
              onExportarExcel={setExportarExcel}
              onExportarPDF={setExportarPDF}
            />
          )}

          {seccionActiva === "inventario" && (
            <section className="admin-placeholder-grid">
              <article className="admin-panel admin-placeholder-card">
                <span className="admin-placeholder-card__icon is-teal">
                  <BoxSeam />
                </span>
                <h2>Catálogo de productos</h2>
                <p>El siguiente paso será conectar los productos existentes para consultar y editar sus datos.</p>
                <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La edición de productos requiere una API y almacenamiento persistente.")}>
                  Preparar gestión
                </button>
              </article>
              <article className="admin-panel admin-placeholder-card">
                <span className="admin-placeholder-card__icon is-amber">
                  <ExclamationTriangle />
                </span>
                <h2>Control de existencias</h2>
                <p>Podremos definir niveles de inventario, alertas de stock bajo y movimientos.</p>
                <button className="btn btn-outline-primary" onClick={() => mostrarAviso("Las existencias reales se habilitarán al conectar el backend.")}>
                  Ver requisitos
                </button>
              </article>
            </section>
          )}

          {seccionActiva === "clientes" && (
            <Clients
              modalNuevoAbierto={modalNuevoClienteAbierto}
              cerrarModalNuevo={() => setModalNuevoClienteAbierto(false)}
              onExportarExcel={setExportarExcel}
              onExportarPDF={setExportarPDF}
            />
          )}

          {seccionActiva === "servicios" && <Servicios />}

          {seccionActiva === "productos" && (
            <Products
              modalNuevoAbierto={modalNuevoProductoAbierto}
              cerrarModalNuevo={() => setModalNuevoProductoAbierto(false)}
              onExportarExcel={setExportarExcel}
              onExportarPDF={setExportarPDF}
            />
          )}
          {seccionActiva === "variantes" && <Variants modalNuevoAbierto={modalNuevaVarianteAbierto} cerrarModalNuevo={() => setModalNuevaVarianteAbierto(false)} />}

          {seccionActiva === "requests" && <Requests />}

          {seccionActiva === "ordenes" && <ServiceOrders modalNuevoAbierto={modalNuevaOrdenAbierto} cerrarModalNuevo={() => setModalNuevaOrdenAbierto(false)} />}

          {seccionActiva === "usuarios" && <Users modalNuevoAbierto={modalNuevoUsuarioAbierto} cerrarModalNuevo={() => setModalNuevoUsuarioAbierto(false)} />}

          {seccionActiva === "remisiones" && (
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-teal">
                <ArrowUpRight />
              </span>
              <h2>Remisiones</h2>
              <p>Esta sección centraliza la gestión y seguimiento de remisiones, pendientes de implementación en el panel.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La gestión de remisiones estará disponible próximamente.")}>
                Ver estado de integración
              </button>
            </section>
          )}

          {seccionActiva === "accesos" && <Accesses modalGenerarAbierto={modalGenerarAccesoAbierto} cerrarModalGenerar={() => setModalGenerarAccesoAbierto(false)} />}
        </div>

        <footer className="admin-footer container-fluid px-3 px-lg-4 py-3 mt-auto">
          <div className="row align-items-center g-2">
            <div className="col-12 col-sm-6 text-center text-sm-start">© 2026 Filumcoat · Panel administrativo</div>
            <div className="col-12 col-sm-6 text-center text-sm-end">
              <CheckCircle className="me-1" /> Sistema administrativo
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
