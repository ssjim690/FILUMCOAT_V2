import { useCallback, useEffect, useState } from "react";

import {
  obtenerTiposPago,
  crearTipoPago,
  actualizarTipoPago,
  actualizarEstadoTipoPago,
} from "./tiposPagoService";

import PaymentTypesTable from "./PaymentTypesTable";
import PaymentTypesForm from "./PaymentTypesForm";

import "./PaymentTypes.css";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

// ==================================================
// MOSTRAR NOTIFICACIONES
// ==================================================

function mostrarToast(mensaje) {
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: mensaje,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
  });
}

// ==================================================
// COMPONENTE PRINCIPAL
// ==================================================

export default function PaymentTypes({
  modalNuevoAbierto,
  cerrarModalNuevo,
}) {
  const [tiposPago, setTiposPago] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [tipoPagoEditar, setTipoPagoEditar] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");

  // ==================================================
  // CARGAR TIPOS DE PAGO
  // ==================================================

  const cargarTiposPago = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const datos = await obtenerTiposPago();

      setTiposPago(datos);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarTiposPago();
  }, [cargarTiposPago]);

  // ==================================================
  // GUARDAR TIPO DE PAGO
  // ==================================================

  async function guardarTipoPago(tipoPago) {
    try {
      setGuardando(true);
      setError("");

      if (tipoPagoEditar) {
        await actualizarTipoPago(
          tipoPagoEditar.tpag_id_tipo_pago,
          tipoPago
        );
      } else {
        await crearTipoPago(tipoPago);
      }

      await cargarTiposPago();

      if (tipoPagoEditar) {
        setTipoPagoEditar(null);
        mostrarToast("El tipo de pago se actualizó correctamente.");
      } else {
        cerrarModalNuevo();
        mostrarToast("El tipo de pago se registró correctamente.");
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setGuardando(false);
    }
  }

  // ==================================================
  // CAMBIAR ESTADO
  // ==================================================

  async function cambiarEstadoTipoPago(tipoPago) {
    const estaDeshabilitado =
      tipoPago.tpag_estado === "Deshabilitado";

    const nuevoEstado = estaDeshabilitado
      ? "Activo"
      : "Deshabilitado";

    const accion = estaDeshabilitado
      ? "habilitar"
      : "deshabilitar";

    const resultado = await Swal.fire({
      title: `¿${estaDeshabilitado ? "Habilitar" : "Deshabilitar"} tipo de pago?`,
      text: `¿Deseas ${accion} ${tipoPago.tpag_nombre}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: `Sí, ${accion}`,
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: `btn ${estaDeshabilitado ? "btn-success" : "btn-danger"} px-3`,
        cancelButton: "btn btn-secondary px-3 me-2",
      },
    });

    if (!resultado.isConfirmed) return;

    try {
      setError("");

      await actualizarEstadoTipoPago(
        tipoPago.tpag_id_tipo_pago,
        nuevoEstado
      );

      await cargarTiposPago();

      mostrarToast(
        estaDeshabilitado
          ? "El tipo de pago se habilitó correctamente."
          : "El tipo de pago se deshabilitó correctamente."
      );
    } catch (error) {
      setError(error.message);
    }
  }

  // ==================================================
  // CERRAR FORMULARIO
  // ==================================================

  function cerrarFormulario() {
    if (tipoPagoEditar) {
      setTipoPagoEditar(null);
    } else {
      cerrarModalNuevo();
    }
  }

  // ==================================================
  // FILTRAR TIPOS DE PAGO
  // ==================================================

const tiposPagoFiltrados = tiposPago.filter((tipoPago) => {
  const texto = busqueda.toLowerCase();

  const coincideBusqueda =
    (tipoPago.tpag_nombre || "").toLowerCase().includes(texto);

  const coincideEstado =
    filtroEstado === "Todos" ||
    tipoPago.tpag_estado === filtroEstado;

  return coincideBusqueda && coincideEstado;
});

  // ==================================================
  // RENDERIZADO
  // ==================================================

  return (
    <section className="payment-types">

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}

          <button
            type="button"
            className="btn btn-outline-danger btn-sm ms-3"
            onClick={cargarTiposPago}
            disabled={cargando}
          >
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && (
        <div className="payment-types__filters">

          <div className="payment-types__search">
            <i className="bi bi-search"></i>

            <input
              type="text"
              className="form-control"
              placeholder="Buscar tipos de pago..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <div className="payment-types__filter">
            <select
              className="form-select"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="Todos">Todos los estados</option>
              <option value="Activo">Activos</option>
              <option value="Inactivo">Inactivos</option>
              <option value="Deshabilitado">Deshabilitados</option>
            </select>
          </div>

        </div>
      )}

      {!cargando && !error && (
        <p className="payment-types__results">
          Mostrando{" "}
          <strong>{tiposPagoFiltrados.length}</strong> de{" "}
          <strong>{tiposPago.length}</strong> tipos de pago
        </p>
      )}

      {cargando ? (
        <div className="payment-types__message">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>

          <p>Cargando tipos de pago...</p>
        </div>
      ) : !error ? (
        <PaymentTypesTable
          tiposPago={tiposPagoFiltrados}
          onEditar={setTipoPagoEditar}
          onCambiarEstado={cambiarEstadoTipoPago}
        />
      ) : null}

      {(modalNuevoAbierto || tipoPagoEditar) && (
        <PaymentTypesForm
          onGuardar={guardarTipoPago}
          onCancelar={cerrarFormulario}
          guardando={guardando}
          tipoPagoInicial={tipoPagoEditar}
          modoEdicion={Boolean(tipoPagoEditar)}
        />
      )}

    </section>
  );
}
