import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { Envelope, InfoCircle, PersonBadge, Telephone, Mailbox } from "react-bootstrap-icons";
import { obtenerHistorialAcceso, enviarCredencialesAcceso } from "./accessesService";
import { formatearFecha } from "./AccessesTable";
import "./Accesses.css";

export default function AccessCodeModal({ acceso, codigo, onCerrar }) {
  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let activo = true;
    obtenerHistorialAcceso(acceso.acc_id_acceso)
      .then((datos) => activo && setHistorial(datos))
      .catch(() => activo && setHistorial([]))
      .finally(() => activo && setCargandoHistorial(false));
    return () => {
      activo = false;
    };
  }, [acceso.acc_id_acceso]);

  async function enviarCorreo() {
    setEnviando(true);
    try {
      await enviarCredencialesAcceso(acceso.acc_id_acceso, codigo);
      Swal.fire({
        icon: "success",
        title: "Correo enviado",
        text: `Las credenciales se enviaron a ${acceso.cli_correo}.`,
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({ icon: "error", title: "No se pudo enviar el correo", text: error.message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="modal show d-block accesses-modal" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-lg modal-dialog-centered accesses-code__dialog">
          <div className="modal-content accesses-code__content">
            <div className="modal-header">
              <h2 className="modal-title fs-5">Acceso generado</h2>
              <button type="button" className="btn-close" onClick={onCerrar} aria-label="Cerrar" disabled={enviando} />
            </div>

            <div className="modal-body accesses-code__body">
              <div className="accesses-code__grid">
                {/* Columna izquierda: datos del cliente + historial */}
                <div className="accesses-code__col">
                  <div className="accesses-code__cliente">
                    <span className="accesses-code__label">Cliente</span>
                    <strong>{acceso.cli_nombre}</strong>
                    <span>
                      <PersonBadge /> {acceso.cli_numero_documento || "Sin documento"}
                    </span>
                    <span>
                      <Mailbox /> {acceso.cli_correo}
                    </span>
                    <span>
                      <Telephone /> {acceso.cli_telefono || "Sin teléfono"}
                    </span>
                  </div>

                  <div className="accesses-code__historial">
                    <div className="accesses-code__historial-header">
                      <span className="accesses-code__label">Historial de accesos</span>
                      <span className="badge text-bg-light border">Total accesos: {historial.length}</span>
                    </div>
                    {cargandoHistorial ? (
                      <small className="text-secondary">Cargando historial...</small>
                    ) : (
                      <ul className="accesses-history__list">
                        {historial.map((evento) => (
                          <li key={evento.aud_id_aud} className="accesses-history__item">
                            <i className="bi bi-clock-history"></i>
                            <div className="accesses-history__info">
                              <small>
                                {evento.aud_evento === "CREAR" ? "Acceso generado" : "Código regenerado"}
                              </small>
                              <small className="text-secondary">{formatearFecha(evento.aud_fecha_registro)}</small>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="accesses-code__aviso">
                    <InfoCircle />
                    <small>Esta vista es temporal. Asegúrese de enviarlo al cliente ahora.</small>
                  </div>
                </div>

                {/* Columna derecha: el código */}
                <div className="accesses-code__col accesses-code__col--codigo">
                  <span className="accesses-code__label">Código de acceso</span>
                  <div className="accesses-code__codigo">{codigo}</div>
                  <small className="text-secondary">
                    El código se mostró por única vez. Si lo pierdes, debes regenerarlo.
                  </small>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onCerrar} disabled={enviando}>
                Cerrar
              </button>
              <button type="button" className="btn btn-primary" onClick={enviarCorreo} disabled={enviando}>
                {enviando ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                    Enviando...
                  </>
                ) : (
                  <>
                    <Envelope className="me-2" />
                    Enviar credenciales por correo
                  </>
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