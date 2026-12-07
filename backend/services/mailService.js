// Servicio de envío de correos con nodemailer.
const nodemailer = require("nodemailer");

let transportador = null;

function obtenerTransportador() {
  if (transportador) return transportador;

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error(
      "Servicio de correo no configurado. Define SMTP_HOST, SMTP_PORT, SMTP_USER y SMTP_PASS en backend/.env.",
    );
  }

  transportador = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE) === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transportador;
}

const REMITENTE = () => `"Filumcoat" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`;

function formatearPrecio(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor || 0));
}

function plantillaBase({ titulo, cuerpo }) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #002233;">
      <div style="background: #002233; padding: 20px 24px; border-radius: 10px 10px 0 0;">
        <span style="font-size: 22px; font-weight: bold; color: #ffffff;">FILUM</span><span style="font-size: 22px; font-weight: bold; color: #00E699;">COAT</span>
      </div>
      <div style="border: 1px solid #C3DAE5; border-top: none; border-radius: 0 0 10px 10px; padding: 24px;">
        <h2 style="margin: 0 0 16px; color: #00364A; font-size: 18px;">${titulo}</h2>
        ${cuerpo}
        <p style="margin: 24px 0 0; color: #678392; font-size: 12px;">
          Este es un mensaje automático del sistema de Filumcoat. Por favor no responder directamente a este correo.
        </p>
      </div>
    </div>`;
}

async function enviarCorreo({ correo, subject, html, text }) {
  const transportador = obtenerTransportador();
  await transportador.sendMail({
    from: REMITENTE(),
    to: correo,
    subject,
    text,
    html,
  });
}

// ---- Correo existente: credenciales de acceso al catálogo ----
async function enviarCredencialesAcceso({ correo, nombre, codigo }) {
  await enviarCorreo({
    correo,
    subject: "Tu código de acceso al catálogo Filumcoat",
    text: `Hola ${nombre}:\n\nTu código de acceso al catálogo web de Filumcoat es: ${codigo}\n\nIngrésalo en la opción "Ingresar" de nuestra página para enviar solicitudes de pedido.\n\nSi no solicitaste este código, ignora este mensaje.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #0E7490;">Filumcoat</h2>
        <p>Hola <strong>${nombre}</strong>:</p>
        <p>Tu código de acceso al catálogo web es:</p>
        <p style="text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 6px;
                  background: #f0f9fb; border: 1px dashed #0E7490; border-radius: 10px;
                  padding: 16px; color: #0E7490;">
          ${codigo}
        </p>
        <p>Ingrésalo en la opción <strong>"Ingresar"</strong> de nuestra página para enviar solicitudes de pedido.</p>
        <p style="color: #888; font-size: 12px;">Si no solicitaste este código, ignora este mensaje.</p>
      </div>`,
  });
}

// ---- NUEVO: solicitud aceptada, con resumen y precios ----
async function enviarSolicitudAceptada({ correo, nombre, idSolicitud, items, subtotal, descuento, total }) {
  const filas = items
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #EEF6FA;">${item.producto}<br>
          <span style="color: #678392; font-size: 12px;">${item.referencia}</span></td>
        <td style="padding: 8px; border-bottom: 1px solid #EEF6FA; text-align: center;">${item.cantidad}</td>
        <td style="padding: 8px; border-bottom: 1px solid #EEF6FA; text-align: right;">${formatearPrecio(item.precio)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #EEF6FA; text-align: right;">${formatearPrecio(item.cantidad * item.precio)}</td>
      </tr>`,
    )
    .join("");

  const html = plantillaBase({
    titulo: "¡Tu solicitud de pedido fue aceptada!",
    cuerpo: `
      <p>Hola <strong>${nombre}</strong>:</p>
      <p>Tu solicitud de pedido <strong>#${idSolicitud}</strong> fue <strong style="color: #0d8a4d;">aceptada</strong>.
      A continuación el resumen con los precios confirmados:</p>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin: 16px 0;">
        <thead>
          <tr style="background: #00364A; color: #ffffff;">
            <th style="padding: 8px; text-align: left;">Producto</th>
            <th style="padding: 8px; text-align: center;">Cant.</th>
            <th style="padding: 8px; text-align: right;">Precio unit.</th>
            <th style="padding: 8px; text-align: right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
      <table style="width: 100%; font-size: 14px;">
        <tr><td style="padding: 4px 8px; text-align: right; color: #678392;">Subtotal:</td>
            <td style="padding: 4px 8px; text-align: right; width: 140px;">${formatearPrecio(subtotal)}</td></tr>
        ${
          Number(descuento) > 0
            ? `<tr><td style="padding: 4px 8px; text-align: right; color: #678392;">Descuento (${descuento}%):</td>
               <td style="padding: 4px 8px; text-align: right;">−${formatearPrecio((subtotal * descuento) / 100)}</td></tr>`
            : ""
        }
        <tr>
          <td style="padding: 8px; text-align: right; font-weight: bold; font-size: 16px; border-top: 2px solid #00364A;">TOTAL:</td>
          <td style="padding: 8px; text-align: right; font-weight: bold; font-size: 16px; border-top: 2px solid #00364A;">${formatearPrecio(total)}</td>
        </tr>
      </table>
      <p>Tu pedido quedó registrado y pronto nos pondremos en contacto contigo para coordinar la entrega y el pago.</p>`,
  });

  const texto = [
    `Hola ${nombre}:`,
    ``,
    `Tu solicitud de pedido #${idSolicitud} fue ACEPTADA.`,
    ``,
    ...items.map(
      (i) =>
        `- ${i.producto} (${i.referencia}) x${i.cantidad} | ${formatearPrecio(i.precio)} c/u = ${formatearPrecio(i.cantidad * i.precio)}`,
    ),
    ``,
    `Subtotal: ${formatearPrecio(subtotal)}`,
    Number(descuento) > 0 ? `Descuento (${descuento}%): -${formatearPrecio((subtotal * descuento) / 100)}` : null,
    `TOTAL: ${formatearPrecio(total)}`,
  ]
    .filter(Boolean)
    .join("\n");

  await enviarCorreo({
    correo,
    subject: `Solicitud #${idSolicitud} aceptada - Filumcoat`,
    html,
    text: texto,
  });
}

// ---- NUEVO: solicitud rechazada, con motivo ----
async function enviarSolicitudRechazada({ correo, nombre, idSolicitud, motivo }) {
  const html = plantillaBase({
    titulo: "Tu solicitud de pedido no pudo ser atendida",
    cuerpo: `
      <p>Hola <strong>${nombre}</strong>:</p>
      <p>Lamentamos informarte que tu solicitud de pedido <strong>#${idSolicitud}</strong> fue
      <strong style="color: #c0392b;">rechazada</strong>.</p>
      ${
        motivo
          ? `<p style="background: #fdf2f0; border: 1px solid #f5c6c0; border-radius: 8px; padding: 12px;">
               <strong>Motivo:</strong> ${motivo}
             </p>`
          : ""
      }
      <p>Si tienes preguntas o deseas ajustar tu pedido, contáctanos directamente y con gusto te atendemos.</p>`,
  });

  await enviarCorreo({
    correo,
    subject: `Solicitud #${idSolicitud} rechazada - Filumcoat`,
    html,
    text: `Hola ${nombre}:\n\nTu solicitud de pedido #${idSolicitud} fue rechazada.${motivo ? `\n\nMotivo: ${motivo}` : ""}\n\nContáctanos si deseas más información.`,
  });
}

function escaparHtml(texto) {
  return String(texto || "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

// ---- NUEVO: código de recuperación de contraseña ----
async function enviarCodigoRecuperacion({ correo, nombre, codigo, minutos = 10, maxIntentos = 3 }) {
  const html = plantillaBase({
    titulo: "Código para recuperar tu contraseña",
    cuerpo: `
      <p>Hola <strong>${escaparHtml(nombre)}</strong>:</p>
      <p>Usa este código para crear una contraseña nueva en Filumcoat:</p>
      <p style="text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px;
                background: #EEF6FA; border: 1px dashed #00364A; border-radius: 10px;
                padding: 16px; color: #00364A;">
        ${codigo}
      </p>
      <p>Vence en <strong>${minutos} minutos</strong> y solo se puede usar una vez.
      Después de ${maxIntentos} intentos fallidos tendrás que pedir uno nuevo.</p>
      <p><strong>No compartas este código con nadie.</strong> Si no lo pediste, ignora este mensaje: tu contraseña actual sigue funcionando.</p>`,
  });

  await enviarCorreo({
    correo,
    subject: "Tu código de recuperación - Filumcoat",
    html,
    text: `Hola ${nombre}:\n\nTu código para recuperar la contraseña es: ${codigo}\n\nVence en ${minutos} minutos y solo se puede usar una vez. No lo compartas con nadie.\n\nSi no lo pediste, ignora este mensaje.`,
  });
}

module.exports = {
  enviarCredencialesAcceso,
  enviarSolicitudAceptada,
  enviarSolicitudRechazada,
  enviarCodigoRecuperacion,
};