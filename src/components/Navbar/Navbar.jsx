import { NavLink } from "react-router-dom";
import { PersonFill, CartFill } from "react-bootstrap-icons";
import { useCart } from "@/context/CartContext";
import { useClient } from "@/context/ClientContext";
import ThemeToggle from "./ThemeToggle";
import "./Navbar.css";

function Navbar() {
  const { itemCount, openCart } = useCart();
  const { isClient, clientCode, logout, openAccess } = useClient();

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
              <NavLink className="nav-link navbar-main-link fw-semibold" to="/services">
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

            <button
              type="button"
              className="navbar-action navbar-main-cart"
              onClick={openCart}
              aria-label={`Carrito de pedidos, ${itemCount} productos`}
            >
              <CartFill />
              <span className="d-none d-sm-inline">Carrito</span>
              {itemCount > 0 && <span className="cart-badge">{itemCount}</span>}
            </button>

            {isClient ? (
              <div className="d-flex align-items-center gap-2">
                <span
                  className="navbar-action navbar-main-login navbar-client-code"
                  title={`Código de cliente: ${clientCode}`}
                >
                  <PersonFill />
                  <span>{clientCode}</span>
                </span>
                <button
                  type="button"
                  className="navbar-action navbar-client-logout"
                  onClick={logout}
                  aria-label="Cerrar sesión de cliente"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
                  </svg>
                  
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="navbar-action navbar-main-login"
                onClick={openAccess}
              >
                <PersonFill />
                <span>Ingresar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
