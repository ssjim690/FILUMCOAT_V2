import { ArrowRepeat, ClockHistory } from "react-bootstrap-icons";

export function formatearFecha(fecha) {
  if (!fecha) return "—";
  const fechaDate = new Date(fecha);
  if (Number.isNaN(fechaDate.getTime())) return String(fecha);
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(fechaDate);
}

function iniciales(nombre) {
  if (!nombre) return "??";
  const partes = nombre.trim().split(/\s+/);
  if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
  return nombre.slice(0, 2).toUpperCase();
}

export default function AccessesTable({ accesos, onRegenerar, onVerHistorial }) {
  if (accesos.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-key fs-1 text-secondary"></i>
        <h3 className="h5 mt-3">No hay accesos generados</h3>
        <p className="text-secondary mb-0">Usa el botón "Generar acceso" para asignar un código a un cliente.</p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-striped table-hover align-middle">
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Código acceso</th>
            <th>Último acceso</th>
            <th>Generado por</th>
            <th className="text-center">Acciones</th>
          </tr>
        </thead>

        <tbody>
          {accesos.map((acceso) => (
            <tr key={acceso.acc_id_acceso}>
              <td>
                <div className="accesses__cliente">
                  <span className="accesses__avatar">{iniciales(acceso.cli_nombre)}</span>
                  <div>
                    <span className="d-block fw-semibold">{acceso.cli_nombre}</span>
                    <small className="text-secondary">{acceso.cli_correo}</small>
                  </div>
                </div>
              </td>
              <td>
                <span className="accesses__codigo-oculto" title="El código se guarda encriptado">
                  <i className="bi bi-shield-lock me-1"></i>••••••
                </span>
              </td>
              <td>{formatearFecha(acceso.acc_ultimo_acceso)}</td>
              <td>{acceso.generado_por || "—"}</td>
              <td className="text-center">
                <div className="d-flex justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-sm accesses__history-button"
                    onClick={() => onVerHistorial(acceso)}
                    title="Ver historial"
                    aria-label={`Ver historial de ${acceso.cli_nombre}`}
                  >
                    <ClockHistory />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary d-inline-flex align-items-center justify-content-center"
                    onClick={() => onRegenerar(acceso)}
                    title="Regenerar código"
                    aria-label={`Regenerar código de ${acceso.cli_nombre}`}
                    >
                      <ArrowRepeat />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}