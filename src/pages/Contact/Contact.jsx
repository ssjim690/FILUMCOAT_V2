import { useState } from 'react';
import {
  Whatsapp,
  Envelope,
  GeoAlt,
  Clock,
  ChevronDown,
} from 'react-bootstrap-icons';
import './Contact.css';

/* ============================================
   ENLACES DE CONTACTO
   ============================================ */

// TODO: cambiar por el número real de WhatsApp de la empresa
const WHATSAPP_URL = 'https://wa.me/573000000000';

const EMAIL_DESTINATARIO = 'filumjarSAS26@gmail.com';
const EMAIL_ASUNTO = 'Cotización de pedidos y precios';
const EMAIL_CUERPO = `Hola FILUMCOAT,

Estoy interesado(a) en recibir información sobre sus productos y servicios. Me gustaría conocer disponibilidad, cotizaciones y el proceso de atención. Quedo atento(a). Muchas gracias.`;

// Abre Gmail en una pestaña nueva con el correo prellenado (asunto + cuerpo)
const GMAIL_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL_DESTINATARIO}&su=${encodeURIComponent(
  EMAIL_ASUNTO,
)}&body=${encodeURIComponent(EMAIL_CUERPO)}`;

const MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Bogot%C3%A1%2C+Colombia';

/* ============================================
   DATOS DE LA VISTA
   ============================================ */

const CANALES = [
  {
    icon: <Whatsapp />,
    titulo: 'WhatsApp',
    texto:
      'Comunícate directamente con nuestro equipo para consultas, cotizaciones y Atención comercial.',
    enlace: WHATSAPP_URL,
  },
  {
    icon: <Envelope />,
    titulo: 'Correo electrónico',
    texto:
      'Envíanos tus consultas, solicitudes o requerimientos comerciales a través de nuestro correo corporativo.',
    enlace: GMAIL_URL,
  },
  {
    icon: <GeoAlt />,
    titulo: 'Ubicación',
    texto:
      'Bogotá, Colombia. Conoce nuestra ubicación y encuentra fácilmente nuestras instalaciones.',
    enlace: MAPS_URL,
  },
  {
    icon: <Clock />,
    titulo: 'Horario de atención',
    texto:
      'Lunes a viernes 8:00 AM - 5:00 PM. Atendemos tus solicitudes dentro de nuestro horario laboral.',
    // Sin enlace: es información, no un canal de contacto
  },
];

const FAQS = [
  {
    pregunta: '¿Cómo puedo hacer la cotización de un producto?',
    respuesta:
    <ol>
      <li>Ingresa al catálogo de productos.</li>
      <li>Selecciona el producto de tu interés.</li>
      <li>Elige las características o variantes disponibles según tus necesidades.</li>
      <li>Haz clic en "Cotizar por WhatsApp".</li>
      <li>Se abrirá una conversación con la información del producto seleccionado para que nuestro equipo pueda brindarte atención personalizada.</li>
    </ol>
  },
  {
    pregunta: '¿Cómo puedo cotizar mas de un producto?',
    respuesta:
    <ol>
      <li>Ingresa al catálogo de productos.</li>
      <li>Selecciona las características o variantes de cada producto.</li>
      <li>Haz clic en "Agregar al carrito" para guardar cada selección.</li>
      <li>Repite el proceso con todos los productos que deseas incluir en la cotización.</li>
      <li>Accede a "Mi carrito de pedidos" o utiliza el icono del carrito ubicado en la parte superior del sitio.</li>
      <li>Verifica el resumen de los productos agregados.</li>
      <li>Envía tu solicitud mediante WhatsApp para que nuestro equipo prepare una cotización acorde a tus requerimientos.</li>
    </ol>
  },
  {
    pregunta: 'Consultar nuestros servicios',
    respuesta:
      <p>¿Deseas obtener más información sobre nuestros servicios de plastificado y fabricación? Conoce sus características, aplicaciones y solicita atención personalizada de manera rápida. Para consultar un servicio:
        <ol>
          <li>Accede a la sección Servicios desde el menú principal.</li>
          <li>Explora los servicios disponibles y selecciona el que sea de tu interés.</li>
          <li>Revisa la descripción, características y detalles proporcionados para conocer el alcance del servicio.</li>
          <li>Si necesitas información adicional, haz clic en la opción de contacto disponible dentro del servicio.</li>
          <li>Serás dirigido a WhatsApp, donde podrás comunicarte directamente con nuestro equipo para resolver tus dudas o recibir asesoría personalizada.</li>
        </ol>
      </p>
  },
  {
    pregunta: '¿Cómo solicito un servicio?',
    respuesta:
    <ol>
      <li>Accede a la sección Servicios.</li>
      <li>Selecciona el servicio que deseas solicitar.</li>
      <li>Haz clic en Solicitar servicio.</li>
      <li>Se abrirá una conversación de WhatsApp con indicaciones para proporcionar la información necesaria.</li>
      <li>Nuestro equipo revisará tu solicitud y te orientará sobre el proceso a seguir según tus requerimientos.</li>
    </ol>
  },
  {
    pregunta: 'Atención a distribuidores y empresas',
    respuesta:
    <ol>
      <li>Ingresa al catálogo de productos.</li>
      <li>Selecciona las características o variantes de cada producto.</li>
      <li>Haz clic en "Agregar al carrito" para guardar cada selección.</li>
      <li>Repite el proceso con todos los productos que deseas incluir en la cotización.</li>
      <li>Accede a "Mi carrito de pedidos" o utiliza el icono del carrito ubicado en la parte superior del sitio.</li>
      <li>Verifica el resumen de los productos agregados.</li>
      <li>Envía tu solicitud mediante WhatsApp para que nuestro equipo prepare una cotización acorde a tus requerimientos.</li>
    </ol>
  },
  {
    pregunta: '¿Cómo recibiré actualizaciones de mi solicitud?',
    respuesta:
    <p>Mantente informado sobre el estado de tus cotizaciones, pedidos y solicitudes realizadas a través de nuestra plataforma.
      ¿Cómo funciona el seguimiento?
      <ol>
        <li>Una vez enviada tu solicitud de pedido, recibirás las notificaciones correspondientes mediante WhatsApp.</li>
        <li>El sistema enviará actualizaciones automáticas cuando se presenten cambios en el estado de tu pedido o servicio.</li>
        <li>Las notificaciones se enviarán al número de contacto proporcionado durante el proceso.</li>
        <li>Si necesitas información adicional, puedes comunicarte directamente con nuestro equipo a través de los canales de atención disponibles. Importante: Todas las actualizaciones se realizan de forma automática para mantenerte informado oportunamente sobre el avance de tus solicitudes.</li>
      </ol>
    </p>
  },
];

const INFO_COMERCIAL = [
  {
    titulo: 'Venta al por mayor',
    texto:
      'Atendemos pedidos para distribuidores y empresas, con cantidades mínimas establecidas según el tipo de producto.',
  },
  {
    titulo: 'Productos estándar y personalizados',
    texto:
      'Fabricamos productos de línea y también desarrollamos soluciones adaptadas a requerimientos específicos de nuestros clientes.',
  },
  {
    titulo: 'Cotizaciones personalizadas',
    texto:
      'Las cotizaciones se elaboran teniendo en cuenta cantidades, especificaciones y necesidades particulares de cada solicitud.',
  },
  {
    titulo: 'Atención a distribuidores y empresas',
    texto:
      'Ofrecemos acompañamiento comercial para distribuidores, negocios y organizaciones que requieran nuestros productos o servicios.',
  },
  {
    titulo: 'Fabricación de piezas a medida',
    texto:
      'Contamos con la capacidad de desarrollar piezas y productos de acuerdo con especificaciones y necesidades de producción.',
  },
];

/* ============================================
   COMPONENTE
   ============================================ */

export default function Contactanos() {
  const [faqAbierta, setFaqAbierta] = useState(null);

  const toggleFaq = (index) => {
    setFaqAbierta((prev) => (prev === index ? null : index));
  };

  return (
    <main className="contact-page">

      {/* === HERO + CANALES === */}
      <section className="contact-hero">
        <div className="container">
          <h1 className="contact-hero__title">Contáctanos</h1>
          <p className="contact-hero__lead">
            ¿Necesitas información sobre nuestros productos o servicios? Nuestro
            equipo está disponible para atenderte a través de nuestros canales
            oficiales y brindarte asesoría personalizada según tus necesidades.
          </p>

          <a
            className="btn-whatsapp"
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Whatsapp size={20} aria-hidden="true" />
            Contactar por WhatsApp
          </a>

          <div className="contact-hero__divider" aria-hidden="true" />

          <div className="row g-4">
            {CANALES.map((canal) => {
              const contenido = (
                <>
                  <span className="canal-card__icon" aria-hidden="true">
                    {canal.icon}
                  </span>
                  <h3 className="canal-card__title">{canal.titulo}</h3>
                  <p className="canal-card__text">{canal.texto}</p>
                </>
              );

              return (
                <div className="col-xl-3 col-md-6" key={canal.titulo}>
                  {canal.enlace ? (
                    <a
                      className="canal-card canal-card--enlace"
                      href={canal.enlace}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {contenido}
                    </a>
                  ) : (
                    <article className="canal-card">{contenido}</article>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* === CANALES Y PROCESOS (ACORDEÓN) === */}
      <section className="contact-canales">
        <div className="container">
          <div className="contact-canales__panel">
            <span className="contact-canales__badge">
              ¿Cómo podemos ayudarte?
            </span>
            <h2 className="contact-canales__title">
              Conoce los diferentes canales y procesos disponibles para
              comunicarte con FILUMJAR SAS y obtener la atención que necesitas.
            </h2>

            <div className="contact-canales__intro">
              <h3>Solicitar cotizaciones</h3>
              <p>
                ¿Deseas conocer el valor de uno o varios de nuestros productos?
                Sigue estos pasos para enviar tu solicitud de cotización de
                forma rápida y sencilla.
              </p>
            </div>

            <div className="contact-accordion">
              {FAQS.map((faq, index) => {
                const abierta = faqAbierta === index;
                return (
                  <div
                    className={`contact-accordion__item${abierta ? ' is-open' : ''}`}
                    key={faq.pregunta}
                  >
                    <button
                      type="button"
                      className="contact-accordion__header"
                      onClick={() => toggleFaq(index)}
                      aria-expanded={abierta}
                    >
                      <span>{faq.pregunta}</span>
                      <ChevronDown
                        className="contact-accordion__chevron"
                        aria-hidden="true"
                      />
                    </button>
                    {abierta && (
                      <div className="contact-accordion__body">
                        {faq.respuesta}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* === INFORMACIÓN COMERCIAL === */}
      <section className="contact-info">
        <div className="container">
          <div className="contact-info__panel">
            <h2 className="contact-info__title">Información comercial</h2>
            <div className="row g-4">
              {INFO_COMERCIAL.map((info) => (
                <div className="col-md-6" key={info.titulo}>
                  <article className="contact-info-card">
                    <h3>{info.titulo}</h3>
                    <p>{info.texto}</p>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* === UBICACIÓN === */}
      <section className="contact-map">
        <div className="container">
          <div className="contact-map__frame">
            <iframe
              title="Ubicación de FILUMJAR SAS - Bogotá, Colombia"
              src="https://www.google.com/maps?q=Bogot%C3%A1,+Colombia&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="contact-map__overlay">
              <h2>Nuestra ubicación</h2>
              <p>Bogotá, Colombia</p>
            </div>
          </div>
        </div>
      </section>

    </main>
  );
}