import { Link, useLocation } from "react-router-dom";
import "./Footer.css";

function Footer() {
  const currentYear = new Date().getFullYear();
  const location = useLocation();
  const whatsappNumber = "3000000000";
  const whatsappMessage = encodeURIComponent("Hola, quisiera recibir información sobre los productos y servicios de FILUMCOAT.");
  const mensajeSoporte = `Hola, equipo de FILUMCOAT.
Deseo reportar una incidencia o realizar una consulta relacionada con FILUMCOAT.

1. TIPO DE SOLICITUD
Marque con una X la opción correspondiente:
[ ] Problema técnico
[ ] Problema de acceso
[ ] Problema con un servicio
[ ] Consulta o solicitud de información
[ ] Solicitud de mejora
[ ] Otro
  
2. DESCRIPCIÓN DE LA SOLICITUD

3. FECHA Y HORA DEL INCIDENTE

4. ESTADO DEL PROBLEMA
Marque con una X la opción correspondiente:
[ ] El problema continúa
[ ] El problema ocurrió una sola vez
[ ] No aplica a mi solicitud
[ ] No estoy seguro
  
Gracias por su atención.
Quedo pendiente de su respuesta.`;
  const enlaceSoporte = `https://mail.google.com/mail/?view=cm&fs=1&${new URLSearchParams({
    to: "soporte@filumcoat.com",
    su: "Reporte de incidencia - FILUMCOAT",
    body: mensajeSoporte,
  })}`;

  return (
    <footer className="pt-5 pb-3 mt-5">
      <div className="container">
        <div className="row g-4">
          <div className="col-12 col-md-6 col-lg-3">
            <h4 className="text-light fw-bold text-uppercase mb-3">FILUMCOAT</h4>
            <p className="footer-text">Soluciones en productos y servicios para nuestros clientes.</p>
          </div>

          <div className="col-6 col-md-6 col-lg-3">
            <h5 className="text-light fw-semibold mb-3">Navegación</h5>

            <ul className="list-unstyled">
              <li className="mb-2">
                <Link to="/" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover">
                  Inicio
                </Link>
              </li>

              <li className="mb-2">
                <Link to="/about" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover">
                  Nosotros
                </Link>
              </li>

              <li className="mb-2">
                <Link to="#" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover">
                  Servicios
                </Link>
              </li>

              <li className="mb-2">
                <Link to="/catalog" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover">
                  Catálogo
                </Link>
              </li>

              <li className="mb-2">
                <Link to="/contact" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover">
                  Contacto
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-6 col-md-6 col-lg-3">
            <h5 className="text-light fw-semibold mb-3">Soporte</h5>

            <ul className="list-unstyled">
              <li className="mb-2">
                <Link
                  className="link-light link-underline-opacity-0 link-underline-opacity-75-hover"
                  to="/help-center"
                  state={{ from: location.pathname + location.search + location.hash }}
                >
                  Centro de ayuda
                </Link>
              </li>

              <li className="mb-2">
                <a href={enlaceSoporte} target="_blank" rel="noopener noreferrer" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover">
                  Reportar un problema
                </a>
              </li>
            </ul>
          </div>

          <div className="col-12 col-md-6 col-lg-3">
            <h5 className="text-light fw-semibold mb-3">Pedidos y atención</h5>

            <p className="footer-text mb-2">¿Tienes preguntas sobre nuestros productos o servicios? Comunícate con nosotros.</p>

            <a href={`https://wa.me/57${whatsappNumber}?text=${whatsappMessage}`} target="_blank" rel="noopener noreferrer" className="btn btn-success mb-3">
              Contactar por WhatsApp
            </a>

            <p className="mb-2">
              <span className="fw-semibold text-light">Teléfono:</span>{" "}
              <a href={`tel:+57${whatsappNumber}`} className="link-light link-underline-opacity-0 link-underline-opacity-75-hover">
                300 000 0000
              </a>
            </p>

            <p className="footer-text mb-0">
              <span className="fw-semibold text-light">Ubicación:</span> Ciudad y dirección de la bodega
            </p>
          </div>
        </div>

        <hr className="border-secondary my-4" />

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
          <p className="footer-text small text-center mb-0">© {currentYear} FILUMCOAT. Todos los derechos reservados.</p>

          <nav aria-label="Enlaces legales" className="d-flex flex-wrap justify-content-center gap-3">
            <Link to="#" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover small">
              Términos y condiciones
            </Link>

            <Link to="#" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover small">
              Política de privacidad
            </Link>

            <Link to="#" className="link-light link-underline-opacity-0 link-underline-opacity-75-hover small">
              Política de pedidos
            </Link>

            <Link to="/admin/login">
              <i className="bi bi-shield-lock me-2"></i>
              Acceso administrativo
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
