import { useState } from "react";
import { useNavigate } from "react-router-dom";

// prettier-ignore
import { Bell, BoxSeam, Cart3, People, HouseDoor, Gear, Search, BoxArrowRight, List, ArrowUpRight, ThreeDots, PlusLg, Calendar3, CheckCircle, ClockHistory, ExclamationTriangle, X, Tools, Box} from "react-bootstrap-icons";

import { cerrarSesion as cerrarSesionAdmin, obtenerSesion, obtenerIniciales } from "@/admin/auth/session";
import { ROLES_LABELS } from "@/admin/auth/roles";
import { tienePermisoVer } from "@/admin/auth/permissions";
import "./AdminDashboard.css";

const secciones = [
  { id: "inicio", modulo: "dashboard", label: "Inicio", icon: HouseDoor },
  { id: "clientes", modulo: "clientes", label: "Clientes", icon: People },
  { id: "servicios", modulo: "servicios", label: "Servicios", icon: Tools },
  { id: "pedidos", modulo: "pedidos", label: "Pedidos", icon: Cart3 },
  { id: "productos", modulo: "productos", label: "Productos", icon: Box },
  { id: "inventario", modulo: "inventario", label: "Inventario", icon: BoxSeam },
  { id: "configuracion", modulo: "configuracion", label: "Configuración", icon: Gear },
];

const pedidosDemo = [
  {
    id: "FC-1048",
    cliente: "María Fernanda López",
    fecha: "28 oct. 2026",
    total: "$248.000",
    estado: "Pendiente",
  },
  {
    id: "FC-1047",
    cliente: "Distribuciones El Roble",
    fecha: "27 oct. 2026",
    total: "$1.280.000",
    estado: "En preparación",
  },
  {
    id: "FC-1046",
    cliente: "Andrés Felipe Ruiz",
    fecha: "27 oct. 2026",
    total: "$96.500",
    estado: "Completado",
  },
  {
    id: "FC-1045",
    cliente: "Hogar & Estilo",
    fecha: "26 oct. 2026",
    total: "$532.000",
    estado: "Completado",
  },
];

const titulos = {
  inicio: ["Resumen general", "Esto es lo que está pasando hoy en Filumcoat."],
  inventario: ["Inventario", "Consulta y organiza tus productos y existencias."],
  pedidos: ["Pedidos", "Revisa el estado de los pedidos de tus clientes."],
  clientes: ["Clientes", "Vista general de los clientes registrados."],
  servicios: ["Servicios", "Consulta y organiza los servicios de Filumcoat."],
  productos: ["Productos", "Consulta y administra el catálogo de productos."],
  configuracion: ["Configuración", "Preferencias generales del panel administrativo."],
};

function EstadoPedido({ estado }) {
  const clase = estado === "Completado" ? "is-completed" : estado === "Pendiente" ? "is-pending" : "is-processing";
  return (
    <span className={`admin-status ${clase}`}>
      <span />
      {estado}
    </span>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [seccionActiva, setSeccionActiva] = useState("inicio");
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [aviso, setAviso] = useState("");

  const sesion = obtenerSesion();

  const nombreUsuario = sesion?.nombre ?? "Usuario";
  const inicialesUsuario = obtenerIniciales(sesion?.nombre);
  const rolUsuario = ROLES_LABELS[sesion?.rol] ?? "Sin rol";

  const seccionesPermitidas = secciones.filter(({ modulo }) => tienePermisoVer(sesion?.permisos, modulo));

  const [titulo, subtitulo] = titulos[seccionActiva];
  const pedidosFiltrados = pedidosDemo.filter((pedido) => `${pedido.id} ${pedido.cliente} ${pedido.estado}`.toLowerCase().includes(busqueda.toLowerCase()));

  function cerrarSesion() {
    cerrarSesionAdmin();
    navigate("/admin/login", { replace: true });
  }

  function seleccionarSeccion(id) {
    setSeccionActiva(id);
    setMenuMovilAbierto(false);
    setAviso("");
  }

  function mostrarAviso(mensaje) {
    setAviso(mensaje);
  }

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
              {id === "pedidos" && <span className="admin-nav__count">4</span>}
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
            <button type="button" className="btn btn-primary admin-primary-action" onClick={() => mostrarAviso("Esta acción estará disponible cuando conectemos el backend.")}>
              <PlusLg className="me-2" />
              Nueva acción
            </button>
          </div>

          {seccionActiva === "inicio" && (
            <>
              <div className="admin-welcome-banner">
                <div>
                  <span>MIÉRCOLES, 28 DE OCTUBRE DE 2026</span>
                  <h2>¡Hola! Bienvenido a tu panel 👋</h2>
                  <p>Administra la operación de Filumcoat desde un solo lugar.</p>
                </div>
                <div className="admin-welcome-banner__graphic" aria-hidden="true">
                  <BoxSeam />
                </div>
              </div>

              <section className="admin-stats-grid" aria-label="Indicadores principales">
                <article className="admin-stat-card">
                  <div className="admin-stat-card__top">
                    <span>Ventas del mes</span>
                    <span className="admin-stat-icon is-teal">
                      <Cart3 />
                    </span>
                  </div>
                  <strong>$8.420.000</strong>
                  <div className="admin-stat-card__foot">
                    <span className="admin-trend is-up">
                      <ArrowUpRight /> 12,8%
                    </span>
                    <span>vs. mes anterior</span>
                  </div>
                </article>
                <article className="admin-stat-card">
                  <div className="admin-stat-card__top">
                    <span>Pedidos recibidos</span>
                    <span className="admin-stat-icon is-blue">
                      <BoxSeam />
                    </span>
                  </div>
                  <strong>48</strong>
                  <div className="admin-stat-card__foot">
                    <span className="admin-trend is-up">
                      <ArrowUpRight /> 8,2%
                    </span>
                    <span>vs. mes anterior</span>
                  </div>
                </article>
                <article className="admin-stat-card">
                  <div className="admin-stat-card__top">
                    <span>Clientes registrados</span>
                    <span className="admin-stat-icon is-purple">
                      <People />
                    </span>
                  </div>
                  <strong>126</strong>
                  <div className="admin-stat-card__foot">
                    <span className="admin-trend is-up">
                      <ArrowUpRight /> 5,4%
                    </span>
                    <span>vs. mes anterior</span>
                  </div>
                </article>
                <article className="admin-stat-card">
                  <div className="admin-stat-card__top">
                    <span>Por preparar</span>
                    <span className="admin-stat-icon is-amber">
                      <ClockHistory />
                    </span>
                  </div>
                  <strong>7</strong>
                  <div className="admin-stat-card__foot">
                    <span className="admin-trend is-neutral">
                      <ExclamationTriangle /> Requiere atención
                    </span>
                  </div>
                </article>
              </section>

              <section className="admin-lower-grid">
                <div className="admin-panel admin-orders-panel">
                  <div className="admin-panel__heading">
                    <div>
                      <h2>Pedidos recientes</h2>
                      <p>Actividad de pedidos de ejemplo</p>
                    </div>
                    <button className="admin-text-button" onClick={() => seleccionarSeccion("pedidos")}>
                      Ver todos <ArrowUpRight />
                    </button>
                  </div>
                  <div className="admin-table-wrap">
                    <table className="table admin-orders-table align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Pedido</th>
                          <th>Cliente</th>
                          <th>Fecha</th>
                          <th>Total</th>
                          <th>Estado</th>
                          <th aria-label="Acciones" />
                        </tr>
                      </thead>
                      <tbody>
                        {pedidosDemo.slice(0, 4).map((pedido) => (
                          <tr key={pedido.id}>
                            <td>
                              <strong>{pedido.id}</strong>
                            </td>
                            <td>{pedido.cliente}</td>
                            <td>{pedido.fecha}</td>
                            <td className="text-nowrap">{pedido.total}</td>
                            <td>
                              <EstadoPedido estado={pedido.estado} />
                            </td>
                            <td>
                              <button
                                className="admin-icon-button admin-row-action"
                                aria-label={`Más opciones para ${pedido.id}`}
                                onClick={() => mostrarAviso(`Las acciones para ${pedido.id} estarán disponibles al conectar el backend.`)}
                              >
                                <ThreeDots />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="admin-panel admin-quick-panel">
                  <div className="admin-panel__heading">
                    <div>
                      <h2>Accesos rápidos</h2>
                      <p>Ve directamente a una sección</p>
                    </div>
                  </div>
                  <div className="admin-quick-links">
                    <button onClick={() => seleccionarSeccion("inventario")}>
                      <span className="admin-quick-links__icon is-teal">
                        <BoxSeam />
                      </span>
                      <span>
                        <strong>Inventario</strong>
                        <small>Productos y existencias</small>
                      </span>
                      <ArrowUpRight />
                    </button>
                    <button onClick={() => seleccionarSeccion("pedidos")}>
                      <span className="admin-quick-links__icon is-blue">
                        <Cart3 />
                      </span>
                      <span>
                        <strong>Pedidos</strong>
                        <small>Seguimiento de compras</small>
                      </span>
                      <ArrowUpRight />
                    </button>
                    <button onClick={() => seleccionarSeccion("clientes")}>
                      <span className="admin-quick-links__icon is-purple">
                        <People />
                      </span>
                      <span>
                        <strong>Clientes</strong>
                        <small>Información de clientes</small>
                      </span>
                      <ArrowUpRight />
                    </button>
                  </div>
                  <div className="admin-inventory-note">
                    <Calendar3 />
                    <span>
                      <strong>Recuerda</strong>Los indicadores son ilustrativos y aún no reflejan datos reales.
                    </span>
                  </div>
                </div>
              </section>
            </>
          )}

          {seccionActiva === "pedidos" && (
            <section className="admin-panel admin-full-panel">
              <div className="admin-panel__heading admin-panel__heading--wrap">
                <div>
                  <h2>Todos los pedidos</h2>
                  <p>Listado ilustrativo para preparar la futura integración.</p>
                </div>
                <div className="admin-search">
                  <Search />
                  <input value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar pedido o cliente" aria-label="Buscar pedido o cliente" />
                </div>
              </div>
              <div className="admin-table-wrap">
                <table className="table admin-orders-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Pedido</th>
                      <th>Cliente</th>
                      <th>Fecha</th>
                      <th>Total</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosFiltrados.map((pedido) => (
                      <tr key={pedido.id}>
                        <td>
                          <strong>{pedido.id}</strong>
                        </td>
                        <td>{pedido.cliente}</td>
                        <td>{pedido.fecha}</td>
                        <td>{pedido.total}</td>
                        <td>
                          <EstadoPedido estado={pedido.estado} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {pedidosFiltrados.length === 0 && <p className="admin-empty-state">No encontramos pedidos con esa búsqueda.</p>}
              </div>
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
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-purple">
                <People />
              </span>
              <h2>Gestión de clientes</h2>
              <p>Esta sección está preparada visualmente. Los perfiles reales deberán llegar desde el backend cuando exista.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("No hay una base de datos de clientes conectada todavía.")}>
                Ver estado de integración
              </button>
            </section>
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

          {seccionActiva === "configuracion" && (
            <section className="admin-panel admin-empty-panel">
              <span className="admin-placeholder-card__icon is-blue">
                <Gear />
              </span>
              <h2>Configuración del panel</h2>
              <p>Las preferencias de la cuenta y los permisos administrativos se implementarán junto con la autenticación del servidor.</p>
              <button className="btn btn-outline-primary" onClick={() => mostrarAviso("La configuración persistente estará disponible después de integrar el backend.")}>
                Ver estado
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
