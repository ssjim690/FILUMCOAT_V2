import { Link, useLocation } from "react-router-dom";

function HelpCenter() {
  const location = useLocation();
  const rutaAnterior = location.state?.from || "/";
  return (
    <main className="container py-4 py-lg-5">
      <div className="mb-4">
        <Link to={rutaAnterior}>
          <i className="bi bi-arrow-left me-2"></i>
          Volver a FILUMCOAT
        </Link>
      </div>

      <section className="rounded-4 p-4 p-lg-5 mb-5">
        <span className="badge text-bg-primary mb-3">CENTRO DE SOPORTE</span>

        <h1 className="display-5 fw-bold mb-3">¿Cómo podemos ayudarte?</h1>

        <p className="text-secondary fs-5 mb-0" style={{ maxWidth: "720px" }}>
          Encuentra orientación para utilizar FILUMCOAT, conocer sus funcionalidades y resolver tus dudas.
        </p>
      </section>

      <section className="mb-5">
        <div className="mb-4">
          <h2 className="h3 fw-bold mb-2">Recursos de ayuda</h2>
          <p className="text-secondary mb-0">Consulta los recursos disponibles para conocer mejor la plataforma.</p>
        </div>

        <div className="row g-4">
          <div className="col-12 col-md-6">
            <article className="card h-100 border shadow-sm rounded-4">
              <div className="card-body p-4 p-lg-5 d-flex flex-column">
                <div className="rounded-3 bg-primary bg-opacity-10 d-flex align-items-center justify-content-center mb-4" style={{ width: "60px", height: "60px" }}>
                  <i className="bi bi-journal-bookmark fs-2 text-primary"></i>
                </div>

                <h3 className="h4 fw-bold mb-3">Manual de usuario</h3>

                <p className="text-secondary mb-4">Aprende a utilizar las funcionalidades de FILUMCOAT mediante instrucciones y guías de uso.</p>

                <div className="alert border rounded-3 mt-auto mb-0">
                  <i className="bi bi-clock-history me-2"></i>
                  El manual estará disponible próximamente.
                </div>
              </div>
            </article>
          </div>

          <div className="col-12 col-md-6">
            <article className="card h-100 border shadow-sm rounded-4">
              <div className="card-body p-4 p-lg-5 d-flex flex-column">
                <div className="rounded-3 bg-primary bg-opacity-10 d-flex align-items-center justify-content-center mb-4" style={{ width: "60px", height: "60px" }}>
                  <i className="bi bi-patch-question fs-2 text-primary"></i>
                </div>

                <h3 className="h4 fw-bold mb-3">Preguntas frecuentes</h3>

                <p className="text-secondary mb-4">Encuentra respuestas a las dudas más comunes relacionadas con el uso de la plataforma y sus servicios.</p>

                <div className="alert border rounded-3 mt-auto mb-0">
                  <i className="bi bi-tools me-2"></i>
                  Esta sección se encuentra en desarrollo.
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="border rounded-4 p-4 p-lg-5">
        <div className="row align-items-center g-4">
          <div className="col-12 col-md">
            <div className="d-flex align-items-center gap-3 mb-3">
              <i className="bi bi-headset fs-2 text-primary"></i>
              <h2 className="h3 fw-bold mb-0">¿Necesitas ayuda adicional?</h2>
            </div>

            <p className="text-secondary mb-0">
              Si tienes algún inconveniente o necesitas realizar una consulta, utiliza la opción de soporte disponible en el sitio de FILUMCOAT.
            </p>
          </div>

          <div className="col-12 col-md-auto">
            <Link to="/" className="btn btn-primary px-4 py-2">
              <i className="bi bi-house-door me-2"></i>
              Ir al sitio
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default HelpCenter;
