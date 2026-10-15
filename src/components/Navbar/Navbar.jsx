import { Link } from "react-router-dom";
import { PersonFill, CartFill } from "react-bootstrap-icons";
import ThemeToggle from "./ThemeToggle";

function Navbar() {
  return (
    <nav className="navbar navbar-expand-lg bg-dark navbar-dark">
      <div className="container">
        {/* Rutas internas: <Link> navega SIN recargar la app (SPA) */}
        <Link className="navbar-brand" to="/">
          FILUMJAR SAS
        </Link>

        <div className="collapse navbar-collapse" id="navbarMain">
          <ul className="navbar-nav ms-auto me-5">
            <li className="nav-item">
              <Link className="nav-link" to="/">
                Inicio
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link" to="/nosotros">
                Nosotros
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link" href="#servicios">
                Servicios
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link" to="/catalog">
                Catálogo
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link" to="/contact">
                Contacto
              </Link>
            </li>

            <li className="nav-item d-md-none">
              <a className="nav-link d-flex align-items-center gap-2" href="/acceder">
                <PersonFill />
                Acceder
              </a>
            </li>
          </ul>
        </div>

        <div className="d-flex align-items-center gap-2 ms-auto">
          {/* Acceder: visible desde md */}
          <Link href="#acceder" className="btn btn-outline-light d-none d-sm-inline-flex align-items-center gap-2">
            <PersonFill />
            <span>Acceder</span>
          </Link>

          {/* Carrito: siempre visible */}
          <Link href="#carrito" className="btn btn-outline-light d-flex align-items-center gap-2">
            <CartFill />

            <span className="d-none d-sm-inline">Carrito</span>
            <span className="d-none d-md-inline"> de pedidos</span>
          </Link>

          {/* Interruptor de tema claro/oscuro */}
          <ThemeToggle />

          {/* Menú hamburguesa */}
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarMain"
            aria-controls="navbarMain"
            aria-expanded="false"
            aria-label="Abrir navegación"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;