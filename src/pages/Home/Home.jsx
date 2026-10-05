import "./Home.css";

import { Link } from "react-router-dom"; // si aún no usan react-router, cambien <Link to> por <a href>

import { useHomeCarousel } from "./Home.js";

import { ArrowRight, ChevronLeft, ChevronRight, FileEarmarkCheckFill, GearFill, Truck } from "react-bootstrap-icons";

import heroImage from "@/assets/imgs/Home/hero-home.jpeg";
import platerosImage from "@/assets/imgs/Home/plateros.png";
import locerosImage from "@/assets/imgs/Home/loceros.jpg";
import rejillasImage from "@/assets/imgs/Home/rejillas.jpg";
import rejillasTwoImage from "@/assets/imgs/Home/rejillas-2.webp";
import canastasImage from "@/assets/imgs/Home/canastas.jpg";
import rejillasThreeImage from "@/assets/imgs/Home/rejillas-3.jpg";
import loceroTwoImage from "@/assets/imgs/Home/locero-2.jpg";

/* =====================================================
   DATOS
   Fuera del componente para que no se recreen en cada render.
   Más adelante estos arreglos pueden venir de la API.
   ===================================================== */

const PRODUCTS = [
  {
    id: "plateros",
    name: "Plateros",
    image: platerosImage,
    alt: "Platero metálico para organizar vajilla",
    to: "/catalogo/plateros",
    description:
      "Plateros diseñados para mantener la vajilla organizada y accesible. Su estructura permite una mejor optimización del espacio y facilita la exhibición.",
  },
  {
    id: "loceros",
    name: "Loceros",
    image: locerosImage,
    alt: "Locero metálico negro con platos",
    to: "/catalogo/loceros",
    description:
      "Loceros ideales para almacenar y exhibir la loza con elegancia. Mantienen las piezas en perfecto estado y aportan organización al espacio.",
  },
  {
    id: "rejillas",
    name: "Rejillas",
    image: rejillasImage,
    alt: "Rejillas metálicas para exhibición",
    to: "/catalogo/rejillas",
    description:
      "Prácticas y resistentes, facilitan la organización de productos. Su diseño adaptable asegura un soporte confiable y una presentación ordenada.",
  },
  {
    id: "rejillas-versatiles",
    name: "Rejillas versátiles",
    image: rejillasTwoImage,
    alt: "Pila de rejillas blancas recién fabricadas",
    to: "/catalogo/rejillas",
    description:
      "Rejillas resistentes y versátiles para la organización y exhibición. Se adaptan a diferentes estructuras y garantizan un soporte seguro.",
  },
  {
    id: "canastas",
    name: "Canastas",
    image: canastasImage,
    alt: "Canastas metálicas de malla con base de madera",
    to: "/catalogo/canastas",
    description:
      "Canastas funcionales y estéticas que permiten almacenar y exhibir productos de forma ordenada. Disponibles en diversos tamaños y estilos.",
  },

{
  id: "rejillas-3",
  name: "Rejillas",
  image: rejillasThreeImage,
  alt: "Rejillas metálicas",
  to: "/catalogo/rejillas",
  description:
    "Rejillas resistentes y funcionales para organización y exhibición.",
},
{
  id: "locero-2",
  name: "Loceros",
  image: loceroTwoImage,
  alt: "Locero metálico",
  to: "/catalogo/loceros",
  description:
    "Loceros diseñados para organizar y exhibir diferentes tipos de vajilla.",
},
];

const BENEFITS = [
  {
    title: "Alta calidad",
    description: "Productos resistentes y materiales cuidadosamente seleccionados.",
    icon: <FileEarmarkCheckFill aria-hidden="true" />,
  },
  {
    title: "Personalización",
    description: "Adaptamos cada pedido según tus necesidades.",
    icon: <GearFill aria-hidden="true" />,
  },
  {
    title: "Entrega rápida",
    description: "Procesos ágiles para entregas eficientes y seguras.",
    icon: <Truck aria-hidden="true" />,
  },
];

function Home() {
    const {
  trackRef,
  carousel,
  updateCarousel,
  scrollCatalog,
} = useHomeCarousel();

return (
    <main className="home">


      {/* =====================================================
          HERO
          ===================================================== */}
      <section className="home-hero">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-6">
              <div className="home-hero__content">
                <span className="home-hero__tag">FABRICACIÓN Y CALIDAD</span>

                <h1 className="home-hero__title">Más de 10 años creando soluciones industriales con precisión y confianza.</h1>

                <p className="home-hero__description">
                  En FILUMCOAT fabricamos productos con altos estándares de calidad, enfocados en innovación, durabilidad y atención personalizada.
                </p>

                {/* Navega a otra vista: es un enlace, no un botón */}
                <Link to="/catalogo" className="home-hero__button">
                  Ver catálogo
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="home-hero__image-wrapper">
                {/* La imagen del hero es lo primero que se ve: prioridad alta, sin lazy */}
                <img src={heroImage} alt="Productos fabricados por FILUMCOAT" className="home-hero__image" fetchPriority="high" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          CATÁLOGO DE PRODUCTOS
          ===================================================== */}
      <section className="home-catalog" aria-labelledby="home-catalog-title">
        <div className="container">
          <h2 className="home-section__title" id="home-catalog-title">
            NUESTRO CATÁLOGO DE PRODUCTOS
          </h2>

          <div className="home-catalog__wrapper">
            {/* Botón anterior */}
            <button
              type="button"
              className="home-catalog__control home-catalog__control--prev"
              aria-label="Productos anteriores"
              onClick={() => scrollCatalog(-1)}
              disabled={carousel.atStart}
              hidden={carousel.pages <= 1}
            >
              <ChevronLeft aria-hidden="true" />
            </button>

            <div className="home-catalog__track" ref={trackRef} onScroll={updateCarousel}>
              {PRODUCTS.map((product) => (
                <div className="home-catalog__item" key={product.id}>
                  <article className="product-card">
                    <div className="product-card__image-wrapper">
                      <img src={product.image} alt={product.alt} className="product-card__image" loading="lazy" decoding="async" />
                    </div>

                    <div className="product-card__content">
                      <h3 className="product-card__title">{product.name}</h3>

                      <p className="product-card__description">{product.description}</p>
                    </div>

                    <Link to={product.to} className="product-card__link">
                      <span>Descubre más</span>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </article>
                </div>
              ))}
            </div>

            {/* Botón siguiente */}
            <button
              type="button"
              className="home-catalog__control home-catalog__control--next"
              aria-label="Siguientes productos"
              onClick={() => scrollCatalog(1)}
              disabled={carousel.atEnd}
              hidden={carousel.pages <= 1}
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </div>

          {/* Indicadores: se generan según las "páginas" reales del carrusel */}
          {carousel.pages > 1 && (
            <div className="home-catalog__indicators" aria-hidden="true">
              {Array.from({ length: carousel.pages }, (_, i) => (
                <span key={i} className={i === carousel.page ? "active" : undefined}></span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =====================================================
          BENEFICIOS
          ===================================================== */}
      <section className="home-benefits" aria-labelledby="home-benefits-title">
        <div className="container">
          <h2 className="home-section__title" id="home-benefits-title">
            BENEFICIOS
          </h2>

          <div className="row g-4">
            {BENEFITS.map((benefit) => (
              <div className="col-12 col-md-4" key={benefit.title}>
                <article className="benefit-card">
                  <div className="benefit-card__icon">{benefit.icon}</div>

                  <h3 className="benefit-card__title">{benefit.title}</h3>

                  <p className="benefit-card__description">{benefit.description}</p>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export default Home;
