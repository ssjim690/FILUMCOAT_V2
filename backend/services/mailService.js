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

async function enviarCredencialesAcceso({ correo, nombre, codigo }) {
  const transportador = obtenerTransportador();

  await transportador.sendMail({
    from: `"Filumcoat" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to: correo,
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

module.exports = { enviarCredencialesAcceso };