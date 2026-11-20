import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import { obtenerAccesos, regenerarAcceso, obtenerHistorialAcceso } from "./accessesService";
import AccessesTable from "./AccessesTable";
import AccessClientPicker from "./AccessClientPicker";
import AccessCodeModal from "./AccessCodeModal";
import "./Accesses.css";

function mostrarToast(mensaje) {
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: mensaje,
    showConfirmButton: false,
    timer: 3500,
    timerProgressBar: true,
  });
}

export default function Accesses({ modalGenerarAbierto, cerrarModalGenerar }) {
  const [accesos, setAccesos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");

  // { acceso, codigo } — el código en claro solo vive aquí, hasta que cierran el modal.
  const [codigoMostrado, setCodigoMostrado] = useState(null);
  const [historialDe, setHistorialDe] = useState(null);

  const cargarAccesos = useCallback(async () => {
    try {
      setCargando(true);
      setError("");
      const datos = await obtenerAccesos();
      setAccesos(datos);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarAccesos();
  }, [cargarAccesos]);

  function manejarGenerado(data) {
    cerrarModalGenerar();
    setCodigoMostrado(data);
  }

  async function manejarRegenerar(acceso) {
    const resultado = await Swal.fire({
      title: "¿Regenerar acceso?",
      html: `Se generará un <strong>nuevo código</strong> para <strong>${acceso.cli_nombre}</strong>.<br>El código anterior quedará <strong>bloqueado</strong> de inmediato.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, regenerar",
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-primary px-3",
        cancelButton: "btn btn-secondary px-3 me-2",
      },
    });

    if (!resultado.isConfirmed) return;

    try {
      setError("");
      const data = await regenerarAcceso(acceso.acc_id_acceso);
      await cargarAccesos();
      setCodigoMostrado(data);
      mostrarToast("Código regenerado. El anterior quedó bloqueado.");
    } catch (error) {
      setError(error.message);
    }
  }

  const accesosFiltrados = useMemo(() => {
    const texto = busqueda.toLowerCase();
    return accesos.filter(
      (a) => a.cli_nombre.toLowerCase().includes(texto) || a.cli_correo.toLowerCase().includes(texto),
    );
  }, [accesos, busqueda]);

  return (
    <section className="accesses">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
          <button type="button" className="btn btn-outline-danger btn-sm ms-3" onClick={cargarAccesos} disabled={cargando}>
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && (
        <div className="accesses__filters">
          <div className="accesses__search">
            <i className="bi bi-search"></i>
            <input
              type="text"
              className="form-control"
              placeholder="Buscar por cliente o correo..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>
      )}

      <p className="accesses__note">
        <i className="bi bi-shield-lock me-1"></i>
        El código de acceso se guarda encriptado — una vez generado, no se puede volver a mostrar en texto
        plano, solo regenerar uno nuevo.
      </p>

      {cargando ? (
        <div className="accesses__message">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
          <p>Cargando accesos...</p>
        </div>
      ) : (
        <AccessesTable accesos={accesosFiltrados} onRegenerar={manejarRegenerar} onVerHistorial={setHistorialDe} />
      )}

      {modalGenerarAbierto && <AccessClientPicker onCerrar={cerrarModalGenerar} onGenerado={manejarGenerado} />}

      {codigoMostrado && (
        <AccessCodeModal
          acceso={codigoMostrado.acceso}
          codigo={codigoMostrado.codigo}
          onCerrar={() => {
            setCodigoMostrado(null);
            cargarAccesos();
          }}
        />
      )}

      {historialDe && <AccessHistoryModal acceso={historialDe} onCerrar={() => setHistorialDe(null)} />}
    </section>
  );
}

function AccessHistoryModal({ acceso, onCerrar }) {
  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    obtenerHistorialAcceso(acceso.acc_id_acceso)
      .then((datos) => activo && setHistorial(datos))
      .catch(() => activo && setHistorial([]))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [acceso.acc_id_acceso]);

  return (
    <>
      <div className="modal show d-block accesses-modal" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-dialog-centered accesses-history__dialog">
          <div className="modal-content accesses-history__content">
            <div className="modal-header">
              <div>
                <h2 className="modal-title fs-5">Historial de accesos</h2>
                <p className="text-secondary small mb-0">{acceso.cli_nombre}</p>
              </div>
              <button type="button" className="btn-close" onClick={onCerrar} aria-label="Cerrar" />
            </div>
            <div className="modal-body">
              {cargando ? (
                <p className="text-secondary text-center py-3">Cargando historial...</p>
              ) : historial.length === 0 ? (
                <p className="text-secondary text-center py-3">No hay eventos registrados.</p>
              ) : (
                <ul className="accesses-history__list">
                  {historial.map((evento) => (
                    <li key={evento.aud_id_aud} className="accesses-history__item">
                      <span className={`badge ${evento.aud_evento === "CREAR" ? "text-bg-success" : "text-bg-warning"}`}>
                        {evento.aud_evento === "CREAR" ? "Generado" : "Regenerado"}
                      </span>
                      <div className="accesses-history__info">
                        <small className="text-secondary">{evento.aud_detalle}</small>
                        <small className="text-secondary">
                          {evento.aud_usuario_nombre ? `Por ${evento.aud_usuario_nombre} · ` : ""}
                          {new Date(evento.aud_fecha_registro).toLocaleString("es-CO")}
                        </small>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  );
}