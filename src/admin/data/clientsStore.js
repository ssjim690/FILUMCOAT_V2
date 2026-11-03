// ─── Store de clientes en localStorage ──────────────────────────────

const STORAGE_KEY = "filumcoat_clientes";
const SEED_FLAG = "filumcoat_clientes_seed_inicializado";

const CLIENTES_SEED = [
  {
    id: "cli-seed-001",
    nombre: "Diana Santofimio",
    correo: "diana.santofimio@correo.com",
    telefono: "3001234567",
    empresa: "Distribuciones La Estrella",
    ciudad: "Bogotá",
    notas: "Cliente frecuente, pedidos mensuales.",
    activo: true,
    esSeed: true,
    creadoEn: "2026-01-15T10:00:00.000Z",
  },
  {
    id: "cli-seed-002",
    nombre: "Andres Felipe Ruiz",
    correo: "andres.ruiz@empresa.com",
    telefono: "3109876543",
    empresa: "Hogar & Estilo",
    ciudad: "Medellín",
    notas: "Interesado en loceros y champuceras.",
    activo: true,
    esSeed: true,
    creadoEn: "2026-02-20T14:30:00.000Z",
  },
  {
    id: "cli-seed-003",
    nombre: "Carlos Eduardo Martínez",
    correo: "carlos.martinez@distribuciones.co",
    telefono: "3205551234",
    empresa: "Distribuciones El Roble",
    ciudad: "Cali",
    notas: "Pedidos al por mayor. Requiere facturación electrónica.",
    activo: true,
    esSeed: true,
    creadoEn: "2026-03-10T08:00:00.000Z",
  },
  {
    id: "cli-seed-004",
    nombre: "Laura Valentina Gómez",
    correo: "laura.gomez@tienda.com",
    telefono: "3154567890",
    empresa: "Tienda Valentina",
    ciudad: "Bucaramanga",
    notas: "",
    activo: false,
    esSeed: true,
    creadoEn: "2026-04-05T16:45:00.000Z",
  },
  {
    id: "cli-seed-005",
    nombre: "Jorge Iván Peña",
    correo: "jorge.pena@ferreteria.com",
    telefono: "3008887766",
    empresa: "Ferretería Central",
    ciudad: "Barranquilla",
    notas: "Compra rejillas y plateros en cantidad.",
    activo: true,
    esSeed: true,
    creadoEn: "2026-05-12T11:15:00.000Z",
  },
];

// Se ejecuta una vez al arrancar la app (ver main.jsx) y es idempotente.
// Los clientes semilla se agregan solo la primera vez (marca en localStorage).
// Después no se vuelven a inyectar: así los cambios y eliminaciones hechos
// desde el CRUD se respetan, y una lista vacía es un estado válido.
export function inicializarClientes() {
  if (localStorage.getItem(SEED_FLAG) === "true") return;

  const merged = [...obtenerClientes()];
  for (const seed of CLIENTES_SEED) {
    if (!merged.find((c) => c.id === seed.id)) {
      merged.push(seed);
    }
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  localStorage.setItem(SEED_FLAG, "true");
}

export function obtenerClientes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function obtenerClientePorId(id) {
  return obtenerClientes().find((c) => c.id === id) || null;
}

export function guardarCliente(cliente) {
  const clientes = obtenerClientes();
  const index = clientes.findIndex((c) => c.id === cliente.id);

  if (index >= 0) {
    clientes[index] = { ...clientes[index], ...cliente };
  } else {
    clientes.push(cliente);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(clientes));
  return cliente;
}

export function generarIdCliente() {
  return "cli-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
}

export function eliminarCliente(id) {
  const clientes = obtenerClientes().filter((c) => c.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clientes));
}

export function toggleActivoCliente(id) {
  const clientes = obtenerClientes();
  const cliente = clientes.find((c) => c.id === id);
  if (cliente) {
    cliente.activo = !cliente.activo;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clientes));
  }
  return cliente;
}
