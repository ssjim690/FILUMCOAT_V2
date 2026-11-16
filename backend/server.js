const express = require("express");
const cors = require("cors");
require("dotenv").config();

const conexion = require("./database");
const clientsRoutes = require("./routes/clients");

const usersRoutes = require("./routes/users");


const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

app.use(express.json());
app.use("/api/clients", clientsRoutes);

app.use("/api/users", usersRoutes);



app.get("/api/estado", (req, res) => {
  res.json({
    mensaje: "El servidor de Filumcoat esta funcionando correctamente",
  });
});

const PORT = process.env.PORT || 3000;
async function iniciarServidor() {
  try {
    const connection = await conexion.getConnection();

    console.log("Conexion con MariaDB exitosa");
    connection.release();

    app.listen(PORT, () => {
      console.log(`Servidor activo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Error al conectar con MariaDB", error.message);
  }
}

iniciarServidor();
