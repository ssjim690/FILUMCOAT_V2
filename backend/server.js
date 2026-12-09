const path = require("path");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, ".env") });

if (!process.env.JWT_SECRET || !String(process.env.JWT_SECRET).trim()) {
  throw new Error(
    "JWT_SECRET no está configurado. Define la variable de entorno en backend/.env antes de iniciar el servidor.",
  );
}

const conexion = require("./database");
const clientsRoutes = require("./routes/clients");
const authRoutes = require("./routes/auth");
const servicesRoutes = require("./routes/services");
const accessesRoutes = require("./routes/accesses");
const solicitudesRoutes = require("./routes/solicitudes");
const productsRoutes = require("./routes/products");
const variantsRoutes = require("./routes/variants");

const usersRoutes = require("./routes/users");
const pedidosRoutes = require("./routes/pedidos");
const ordenesRoutes = require("./routes/ordenes");

const pagosRoutes = require("./routes/pagos");
const tiposPagoRoutes = require("./routes/tiposPago");

const app = express();

const REQUIRED_PORT = Number(process.env.PORT) || 3000;

if (!Number.isInteger(REQUIRED_PORT) || REQUIRED_PORT <= 0) {
  throw new Error("La variable PORT debe ser un número entero válido.");
}

app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

const uploadsPath = path.join(__dirname, "uploads");

app.use("/uploads", express.static(uploadsPath));
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/clients", clientsRoutes);
app.use("/api/services", servicesRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/variants", variantsRoutes);

app.use("/api/users", usersRoutes);
app.use("/api/accesses", accessesRoutes);
app.use("/api/solicitudes", solicitudesRoutes);

app.use("/api/catalogo", require("./routes/catalogo"));
app.use("/api/pedidos", pedidosRoutes);
app.use("/api/ordenes", ordenesRoutes);
app.use("/api/recuperacion", require("./routes/recuperacion"));

app.use("/api/pagos", pagosRoutes);
app.use("/api/tipos-pago", tiposPagoRoutes);

app.get("/api/estado", (req, res) => {
  res.json({
    mensaje: "El servidor de Filumcoat esta funcionando correctamente",
  });
});

async function iniciarServidor() {
  try {
    const connection = await conexion.getConnection();

    console.log("Conexion con MariaDB exitosa");
    connection.release();

    app.listen(REQUIRED_PORT, () => {
      console.log(`Servidor activo en http://localhost:${REQUIRED_PORT}`);
    });
  } catch (error) {
    console.error("Error al conectar con MariaDB", error.message);
  }
}

iniciarServidor();