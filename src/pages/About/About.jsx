import "./About.css";

function About() {
  return (
    <main className="nosotros">
      {/* ENCABEZADO */}
      <section className="nosotros-header">
        <div className="container py-5 text-center text-lg-start">
          <h1 className="fw-bold mb-1">QUIÉNES SOMOS</h1>

          <p className="fw-bold fs-5 mb-0">Más de 10 años fabricando con calidad y dedicación</p>
        </div>
      </section>

      {/* CONTENIDO */}
      <section className="nosotros-content py-5">
        <div className="container">
          <div className="row g-4 align-items-stretch">
            {/* COLUMNA IZQUIERDA */}
            <div className="col-lg-7">
              {/* d-flex flex-column: permite que las estadísticas (mt-auto) queden pegadas abajo */}
              <div className="nosotros-card h-100 d-flex flex-column">
                <h2 className="h3 fw-bold mb-4">Nuestra empresa</h2>

                <p>
                  FILUMJAR SAS es una empresa ubicada en Bosa San José, dedicada a la producción de artículos en alambre plastificado como loceros, plateros, champuseras y otros,
                  además de ofrecer el servicio especializado de plastificado de piezas metálicas. Con más de 10 años de trayectoria, hemos consolidado procesos de fabricación y
                  comercialización que nos permiten atender a diferentes clientes, principalmente distribuidoras y empresas, garantizando calidad y cumplimiento en cada entrega.
                </p>

                <p>
                  La gestión administrativa y operativa está liderada por nuestro propietario y administrador general, Fredy Jiménez, quien coordina de manera cercana la atención
                  de pedidos, la organización de entregas y la comunicación con nuestros clientes, asegurando un servicio confiable y personalizado.
                </p>

                <p className="mb-4">
                  En respuesta al crecimiento de nuestras operaciones, trabajamos continuamente en la implementación de herramientas tecnológicas que fortalezcan la organización de
                  procesos administrativos y optimicen la gestión de pedidos e inventarios, reafirmando nuestro compromiso con la innovación y la excelencia.
                </p>

                {/* ESTADÍSTICAS */}
                <div className="row g-3 mt-auto">
                  <div className="col-12 col-md-4">
                    <div className="nosotros-stat h-100 text-center">
                      <div className="fs-3 fw-bold">+10 años</div>

                      <div>En el mercado</div>
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <div className="nosotros-stat h-100 text-center">
                      <div className="fs-3 fw-bold">B2B</div>

                      <div>Modelo mayorista</div>
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <div className="nosotros-stat h-100 text-center">
                      <div className="fs-3 fw-bold">100%</div>

                      <div>Fabricación propia</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* COLUMNA DERECHA */}
            <div className="col-lg-5">
              <div className="d-flex flex-column gap-4 h-100">
                {/* CLIENTES */}
                <div className="nosotros-card flex-grow-1">
                  <h2 className="h3 fw-bold mb-4">Nuestros clientes</h2>

                  <p className="mb-0">
                    Atendemos principalmente a distribuidoras y empresas que requieren productos en alambre plastificado y servicios de recubrimiento metálico. Nuestros clientes
                    valoran la calidad, el cumplimiento en tiempos de entrega y la atención personalizada que ofrecemos en cada pedido. Gracias a la confianza depositada en
                    nosotros, hemos construido relaciones duraderas que nos permiten crecer junto a ellos y adaptarnos a sus necesidades específicas.
                  </p>
                </div>

                {/* MODELO DE NEGOCIO */}
                <div className="nosotros-card flex-grow-1">
                  <h2 className="h3 fw-bold mb-4">Modelo de negocio</h2>

                  <p className="mb-0">
                    Nuestro modelo de negocio combina la fabricación de productos en alambre plastificado con el servicio de recubrimiento de piezas metálicas. Trabajamos
                    principalmente con distribuidoras y empresas, ofreciendo artículos resistentes y funcionales, junto con soluciones personalizadas que garantizan calidad y
                    cumplimiento en cada entrega.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default About;