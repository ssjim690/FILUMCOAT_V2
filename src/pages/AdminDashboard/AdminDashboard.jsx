
import { useNavigate } from "react-router-dom";
import {
  BoxSeam,
  Cart3,
  People,
  BoxArrowRight,
} from "react-bootstrap-icons";

export default function AdminDashboard() {
  const navigate = useNavigate();

  function cerrarSesion() {
    navigate("/admin/login");
  }

  return (
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-5">
        <div>
          <p className="text-secondary mb-1">FILUMCOAT</p>
          <h1 className="fw-bold mb-2">Panel administrativo</h1>
          <p className="text-secondary mb-0">
            Bienvenido al área de gestión.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={cerrarSesion}
        >
          <BoxArrowRight className="me-2" aria-hidden="true" />
          Volver al login
        </button>
      </div>

      <div className="row g-4">
        <div className="col-12 col-md-4">
          <div className="card h-100">
            <div className="card-body p-4">
              <BoxSeam size={32} className="mb-3" aria-hidden="true" />
              <h2 className="h5 fw-bold">Inventario</h2>
              <p className="text-secondary mb-0">
                Aquí se gestionarán los productos y las existencias.
              </p>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="card h-100">
            <div className="card-body p-4">
              <Cart3 size={32} className="mb-3" aria-hidden="true" />
              <h2 className="h5 fw-bold">Pedidos</h2>
              <p className="text-secondary mb-0">
                Aquí se consultarán y gestionarán los pedidos.
              </p>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="card h-100">
            <div className="card-body p-4">
              <People size={32} className="mb-3" aria-hidden="true" />
              <h2 className="h5 fw-bold">Clientes</h2>
              <p className="text-secondary mb-0">
                Aquí se administrará la información de los clientes.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="alert alert-info mt-4" role="status">
        Esta es una vista de demostración. Las funciones administrativas
        todavía no están implementadas.
      </div>
    </main>
  );
}
