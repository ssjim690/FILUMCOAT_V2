import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import { obtenerClientesParaAcceso, generarAcceso } from "./accessesService";
import "./Accesses.css";

const TIPOS = [
  { id: "Todos", label: "Todos" },
  { id: "Distribuidora", label: "Distribuidoras" },
  { id: "Empresa", label: "Empresas" },
  { id: "Persona", label: "Personas" },
];

function iniciales(nombre) {
  if (!nombre) return "??";
  const partes = nombre.trim().split(/\s+/);
  if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
  return nombre.slice(0, 2).toUpperCase();
}

const COLOR_TIPO = {
  Persona: "#7ddba3",
  Empresa: "#f5c26b",
  Distribuidora: "#8ec5f5",
};

export default function AccessClientPicker({ onCerrar, onGenerado }) {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [tipo, setTipo] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");
  const [seleccionado, setSeleccionado] = useState(null);
  const [generando, setGenerando] = useState(false);

  useEffect(() => {
    let activo = true;
    obtenerClientesParaAcceso()
      .then((datos) => activo && setClientes(datos))
      .catch((e) => activo && setError(e.message))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, []);

  const clientesFiltrados = useMemo(() => {
    const texto = busqueda.toLowerCase();
    return clientes.filter((c) => {
      const coincideTipo = tipo === "Todos" || c.cli_tipo === tipo;
      const coincideBusqueda = c.cli_nombre.toLowerCase().includes(texto) || c.cli_correo.toLowerCase().includes(texto);
      return coincideTipo && coincideBusqueda;
    });
  }, [clientes, tipo, busqueda]);

  async function confirmarGeneracion() {
    if (!seleccionado) return;
    setGenerando(true);
    try {
      const data = await generarAcceso(seleccionado);
      onGenerado(data);
    } catch (error) {
      Swal.fire({ icon: "error", title: "No se pudo generar el acceso", text: error.message });
    } finally {
      setGenerando(false);
    }
  }

  return (
    <>
      <div className="modal show d-block accesses-modal" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-lg modal-dialog-centered accesses-picker__dialog">
          <div className="modal-content accesses-picker__content">
            <div className="modal-header">
              <div>
                <h2 className="modal-title fs-5">Generar acceso</h2>
                <p className="text-secondary small mb-0">
                  Selecciona el cliente al que quieres generarle un código de acceso. Solo se puede elegir uno a la vez.
                </p>
              </div>
              <button type="button" className="btn-close" onClick={onCerrar} aria-label="Cerrar" disabled={generando} />
            </div>

            <div className="modal-body accesses-picker__body">
              {error && <div className="alert alert-danger">{error}</div>}

              {cargando ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-info" role="status">
                    <span className="visually-hidden">Cargando...</span>
                  </div>
                  <p className="mt-2 text-secondary">Cargando clientes...</p>
                </div>
              ) : (
                <>
                  <div className="accesses-picker__tabs">
                    {TIPOS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`accesses-picker__tab ${tipo === t.id ? "is-active" : ""}`}
                        onClick={() => setTipo(t.id)}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="accesses-picker__search">
                    <i className="bi bi-search"></i>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Buscar cliente por nombre..."
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                    />
                  </div>

                  <div className="accesses-picker__list">
                    {clientesFiltrados.map((cliente) => {
                      const tieneAcceso = Number(cliente.tiene_acceso) === 1;
                      return (
                        <label
                          key={cliente.cli_id_cliente}
                          className={`accesses-picker__item ${tieneAcceso ? "is-disabled" : ""} ${
                            seleccionado === cliente.cli_id_cliente ? "is-selected" : ""
                          }`}
                        >
                          <input
                            type="radio"
                            name="cliente-acceso"
                            className="form-check-input"
                            disabled={tieneAcceso}
                            checked={seleccionado === cliente.cli_id_cliente}
                            onChange={() => setSeleccionado(cliente.cli_id_cliente)}
                          />
                          <span
                            className="accesses__avatar"
                            style={{ backgroundColor: COLOR_TIPO[cliente.cli_tipo] || "#cfe8f3" }}
                          >
                            {iniciales(cliente.cli_nombre)}
                          </span>
                          <span className="accesses-picker__info">
                            <strong>{cliente.cli_nombre}</strong>
                            <small className={tieneAcceso ? "text-warning-emphasis" : "text-secondary"}>
                              {tieneAcceso ? "Ya tiene un acceso generado" : cliente.cli_correo}
                            </small>
                          </span>
                          <span className="accesses-picker__badges">
                            <span className={`badge ${cliente.cli_estado === "Activo" ? "text-bg-success" : "text-bg-secondary"}`}>
                              {cliente.cli_estado}
                            </span>
                            <span className="badge text-bg-light border">{cliente.cli_tipo}</span>
                          </span>
                        </label>
                      );
                    })}

                    {clientesFiltrados.length === 0 && (
                      <p className="text-center text-secondary py-4 mb-0">No hay clientes que coincidan con la búsqueda.</p>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onCerrar} disabled={generando}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={confirmarGeneracion}
                disabled={!seleccionado || generando}
              >
                {generando ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                    Generando...
                  </>
                ) : (
                  "Generar acceso"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  );
}