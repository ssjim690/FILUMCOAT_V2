
import { Link } from "react-router-dom";
import { ArrowRight } from "react-bootstrap-icons";
import { services } from "./Services.js";
import "./Services.css";

export default function Services() {
  return (
    <main className="services-page">
      {/* Encabezado */}
      <section className="services-header">
        <div className="container py-5">
          <div className="row">
            <div className="col-12 col-lg-9">
              <p className="services-header__eyebrow mb-2">
                Nuestros servicios
              </p>

              <h1 className="services-header__title mb-3">
                Servicios especializados
              </h1>

              <p className="services-header__description mb-0">
                Soluciones de acabado para piezas metálicas,
                adaptadas a las necesidades de cada proyecto.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tarjetas */}
      <section className="container py-5">
        <div className="row g-4">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <div className="col-12 col-md-6" key={service.id}>
                <article className="card services-card h-100">
                  <div className="card-body d-flex flex-column flex-sm-row align-items-start gap-3 p-4">
                    <div className="services-card__icon flex-shrink-0">
                      <Icon aria-hidden="true" />
                    </div>

                    <div className="d-flex flex-column flex-grow-1">
                      <h2 className="services-card__title">
                        {service.title}
                      </h2>

                      <p className="services-card__description">
                        {service.description}
                      </p>

                      <Link
                        to="/contacto"
                        className="btn btn-primary services-card__button mt-auto align-self-start"
                      >
                        Solicitar este servicio
                        <ArrowRight className="ms-2" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
