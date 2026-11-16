const path = require("path");
const mysql = require("mysql2/promise");
const dotenv = require("dotenv");

const envPath = path.resolve(__dirname, ".env");
dotenv.config({ path: envPath });

const requiredEnv = ["DB_HOST", "DB_USER", "DB_NAME", "DB_PORT"];
const missingEnv = requiredEnv.filter((key) => {
  const value = process.env[key];
  return value === undefined || String(value).trim() === "";
});

if (process.env.DB_PASSWORD === undefined) {
  missingEnv.push("DB_PASSWORD");
}

if (missingEnv.length > 0) {
  throw new Error(
    `Faltan variables de entorno obligatorias para MariaDB: ${missingEnv.join(", ")}.`,
  );
}

const conexion = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = conexion;
