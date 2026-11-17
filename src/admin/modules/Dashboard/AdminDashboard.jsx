import { useState } from "react";
import { useNavigate } from "react-router-dom";

// prettier-ignore
import { Bell, BoxSeam, Cart3, People, HouseDoor, Gear, Search, BoxArrowRight, List, ArrowUpRight, ThreeDots, PlusLg, Calendar3, CheckCircle, ClockHistory, ExclamationTriangle, X, Tools, Box} from "react-bootstrap-icons";

import { cerrarSesion as cerrarSesionAdmin, obtenerSesion, obtenerIniciales } from "@/admin/auth/session";
import { ROLES_LABELS } from "@/admin/auth/roles";
import { tienePermisoVer } from "@/admin/auth/permissions";
import "./AdminDashboard.css";

import Clients from "@/admin/modules/Clients/Clients";

const secciones = [
  { id: "dashboard", modulo: "dashboard", label: "Dashboard", icon: HouseDoor },
  { id: "clientes", modulo: "clientes", label: "Clientes", icon: People },
  { id: "solicitudes", modulo: "solicitudes", label: "Solicitudes", icon: Search },
  { id: "pedidos", modulo: "pedidos", label: "Pedidos", icon: Cart3 },
  { id: "productos", modulo: "productos", label: "Productos", icon: Box },
  { id: "inventario", modulo: "inventario", label: "Inventario", icon: BoxSeam },
  { id: "servicios", modulo: "servicios", label: "Servicios", icon: Tools },
  { id: "ordenes", modulo: "ordenes", label: "Órdenes de servicio", icon: Calendar3 },
  { id: "usuarios", modulo: "usuarios", label: "Usuarios", icon: People },
  { id: "remisiones", modulo: "remisiones", label: "Remisiones", icon: ArrowUpRight },
];

const titulos = {
  dashboard: ["Resumen general", "Esto es lo que está pasando hoy en Filumcoat."],
  clientes: ["Clientes", "Consulta y administra los clientes registrados en FILUMCOAT."],
  solicitudes: ["Solicitudes", "Revisa las solicitudes activas y pendientes del negocio."],
  pedidos: ["Pedidos", "Revisa el estado de los pedidos de tus clientes."],
  productos: ["Productos", "Consulta y administra el catálogo de productos."],
  inventario: ["Inventario", "Consulta y organiza tus productos y existencias."],
  servicios: ["Servicios", "Consulta y organiza los servicios de Filumcoat."],
  ordenes: ["Órdenes de servicio", "Controla las órdenes de servicio y su avance operativo."],
  usuarios: ["Usuarios", "Administra los usuarios del panel y su acceso al sistema."],
  remisiones: ["Remisiones", "Gestiona las remisiones y sus movimientos asociados."],
};

export default function AdminDashboard() {
  const sesion = obtenerSesion();

  const seccionesPermitidas = secciones.filter(({ modulo }) => tienePermisoVer(sesion?.permisos, modulo));

  const navigate = useNavigate();
  const [seccionActiva, setSeccionActiva] = useState(() => seccionesPermitidas[0]?.id ?? "dashboard");
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [aviso, setAviso] = useState("");

  const [modalNuevoClienteAbierto, setModalNuevoClienteAbierto] = useState(false);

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
    setAviso(mensaje);
  }

  // exportar excel
  const [exportarExcel, setExportarExcel] = useState(null);
  const [exportarPDF, setExportarPDF] = useState(null);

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
            <span className="admin-demo-pill">
              <span /> Modo demostración
            </span>
            <button
              className="admin-icon-button admin-notification"
              type="button"
              onClick={() => mostrarAviso("No tienes notificaciones nuevas en esta demostración.")}
              aria-label="Notificaciones"
            >
              <Bell />
              <i />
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
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-blue">
                <Cart3 />
              </span>
              <h2>Gestión de pedidos</h2>
              <p>Aquí podrás consultar y administrar los pedidos que ofrece Filumcoat. La gestión de pedidos se implementará en la siguiente etapa.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La gestión de pedidos estará disponible próximamente.")}>
                Ver estado de integración
              </button>
            </section>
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

          {seccionActiva === "servicios" && (
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-teal">
                <BoxSeam />
              </span>
              <h2>Gestión de servicios</h2>
              <p>Aquí podrás consultar y administrar los servicios que ofrece Filumcoat. La gestión de servicios se implementará en la siguiente etapa.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La gestión de servicios estará disponible próximamente.")}>
                Ver estado de integración
              </button>
            </section>
          )}

          {seccionActiva === "productos" && (
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-blue">
                <BoxSeam />
              </span>
              <h2>Catálogo de productos</h2>
              <p>Aquí podrás consultar y administrar los productos del catálogo de Filumcoat. La gestión de productos se implementará próximamente.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La gestión de productos estará disponible próximamente.")}>
                Ver estado de integración
              </button>
            </section>
          )}

          {seccionActiva === "solicitudes" && (
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-teal">
                <Search />
              </span>
              <h2>Solicitudes</h2>
              <p>Las solicitudes del negocio se revisarán en esta sección cuando se conecte la lógica de seguimiento y asignación.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La gestión de solicitudes estará disponible próximamente.")}>
                Ver estado de integración
              </button>
            </section>
          )}

          {seccionActiva === "ordenes" && (
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-amber">
                <Calendar3 />
              </span>
              <h2>Órdenes de servicio</h2>
              <p>Aquí podrás revisar y controlar las órdenes de servicio en curso y su seguimiento operativo.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La gestión de órdenes de servicio estará disponible próximamente.")}>
                Ver estado de integración
              </button>
            </section>
          )}

          {seccionActiva === "usuarios" && (
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-blue">
                <People />
              </span>
              <h2>Usuarios</h2>
              <p>La administración de usuarios y accesos se habilitará cuando se complete la gestión interna del panel.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La administración de usuarios estará disponible próximamente.")}>
                Ver estado de integración
              </button>
            </section>
          )}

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

          <footer className="admin-footer">
            <span>© 2026 Filumcoat · Panel administrativo</span>
            <span>
              <CheckCircle /> Interfaz de demostración
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
