import { PersonFill, CartFill } from "react-bootstrap-icons";

function Navbar() {
  return (
    <nav className="navbar navbar-expand-lg bg-dark navbar-dark">
      <div className="container">
        <a className="navbar-brand" href="/">
          FILUMJAR SAS
        </a>

        <div className="collapse navbar-collapse" id="navbarMain">
          <ul className="navbar-nav ms-auto me-5">
            <li className="nav-item">
              <a className="nav-link" href="/">
                Inicio
              </a>
            </li>

            <li className="nav-item">
              <a className="nav-link" href="#nosotros">
                Nosotros
              </a>
            </li>

            <li className="nav-item">
              <a className="nav-link" href="#servicios">
                Servicios
              </a>
            </li>

            <li className="nav-item">
              <a className="nav-link" href="#catalogo">
                Catálogo
              </a>
            </li>

            <li className="nav-item">
              <a className="nav-link" href="#contacto">
                Contacto
              </a>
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
          <a href="#acceder" className="btn btn-outline-light d-none d-sm-inline-flex align-items-center gap-2">
            <PersonFill />
            <span>Acceder</span>
          </a>

          {/* Carrito: siempre visible */}
          <a href="#carrito" className="btn btn-outline-light d-flex align-items-center gap-2">
            <CartFill />

            <span className="d-none d-sm-inline">Carrito</span>
            <span className="d-none d-md-inline"> de pedidos</span>
          </a>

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
