import { NavLink, Link } from "react-router-dom";
import { PersonFill, CartFill } from "react-bootstrap-icons";
import ThemeToggle from "./ThemeToggle";
import "./Navbar.css";

function Navbar() {
  return (
    <nav className="navbar navbar-expand-lg navbar-main py-3">
      <div className="container">
        <NavLink className="navbar-brand fw-bold me-lg-4" to="/">
          FILUM
          <span className="navbar-brand-accent">COAT</span>
        </NavLink>

        <button
          className="navbar-toggler navbar-main-toggler border-0 shadow-none"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarMain"
          aria-controls="navbarMain"
          aria-expanded="false"
          aria-label="Abrir o cerrar navegación"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarMain">
          <ul className="navbar-nav mx-lg-auto my-3 my-lg-0 gap-lg-1">
            <li className="nav-item">
              <NavLink className="nav-link navbar-main-link fw-semibold" to="/" end>
                Inicio
              </NavLink>
            </li>

            <li className="nav-item">
              <NavLink className="nav-link navbar-main-link fw-semibold" to="/about">
                Nosotros
              </NavLink>
            </li>

            <li className="nav-item">
              <NavLink className="nav-link navbar-main-link fw-semibold" to="/catalog">
                Catálogo
              </NavLink>
            </li>

            <li className="nav-item">
              <NavLink className="nav-link navbar-main-link fw-semibold" to="/Services">
                Servicios
              </NavLink>
            </li>

            <li className="nav-item">
              <NavLink className="nav-link navbar-main-link fw-semibold" to="/contact">
                Contáctanos
              </NavLink>
            </li>
          </ul>

          <div className="d-flex align-items-center gap-2 mt-3 mt-lg-0 navbar-main-actions">
            <div className="navbar-theme-button">
              <ThemeToggle />
            </div>

            <Link className="navbar-action navbar-main-cart" to="" aria-label="Carrito de pedidos">
              <CartFill />
              <span className="d-none d-sm-inline">Carrito</span>
            </Link>

            <Link className="navbar-action navbar-main-login" to="">
              <PersonFill />
              <span>Ingresar</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
