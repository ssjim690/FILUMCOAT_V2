import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";

import { obtenerVariantes, obtenerCatalogosVariantes, registrarVariante, actualizarVariante, cambiarEstadoVariante, eliminarVariante } from "./variantsService";

import VariantsTable from "./VariantsTable";
import VariantsForm from "./VariantsForm";

import "./Variants.css";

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

export default function Variants({ modalNuevoAbierto, cerrarModalNuevo }) {
  const [variantes, setVariantes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [colores, setColores] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [varianteEditar, setVarianteEditar] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [filtroProducto, setFiltroProducto] = useState("Todos");

  const [paginaActual, setPaginaActual] = useState(1);

  const variantesPorPagina = 10;

  // Cargar variantes y catálogos.
  const cargarVariantes = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const [datosVariantes, catalogos] = await Promise.all([obtenerVariantes(), obtenerCatalogosVariantes()]);

      setVariantes(datosVariantes);
      setProductos(catalogos.productos);
      setColores(catalogos.colores);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarVariantes();
  }, [cargarVariantes]);

  // Registrar o actualizar variante.
  async function guardarVariante(variante) {
    try {
      setGuardando(true);
      setError("");

      if (varianteEditar) {
        await actualizarVariante(varianteEditar.varp_id_variante, variante);
      } else {
        await registrarVariante(variante);
      }

      await cargarVariantes();

      if (varianteEditar) {
        setVarianteEditar(null);
        mostrarToast("La variante se actualizó correctamente.");
      } else {
        cerrarModalNuevo?.();
        mostrarToast("La variante se registró correctamente.");
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setGuardando(false);
    }
  }

  // Cambiar estado.
  async function cambiarEstado(variante) {
    if (variante.varp_estado === "Descontiuado") return;

    const estaInactiva = variante.varp_estado === "Inactivo";

    const nuevoEstado = estaInactiva ? "Activo" : "Inactivo";
    const accion = estaInactiva ? "activar" : "desactivar";

    const resultado = await Swal.fire({
      title: `¿${estaInactiva ? "Activar" : "Desactivar"} variante?`,
      text: `¿Deseas ${accion} ${variante.varp_modelo}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: `Sí, ${accion}`,
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: `btn ${estaInactiva ? "btn-success" : "btn-danger"} px-3`,
        cancelButton: "btn btn-secondary px-3 me-2",
      },
    });

    if (!resultado.isConfirmed) return;

    try {
      await cambiarEstadoVariante(variante.varp_id_variante, nuevoEstado);

      await cargarVariantes();

      mostrarToast(`La variante se ${accion} correctamente.`);
    } catch (error) {
      setError(error.message);
    }
  }

  // Eliminar variante.
  async function eliminar(variante) {
    const resultado = await Swal.fire({
      title: "¿Eliminar variante?",
      text: `¿Estás seguro de que deseas eliminar ${variante.varp_modelo}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: "btn btn-danger px-3",
        cancelButton: "btn btn-secondary px-3 me-2",
      },
    });

    if (!resultado.isConfirmed) return;

    try {
      await eliminarVariante(variante.varp_id_variante);

      await cargarVariantes();

      mostrarToast("La variante se eliminó correctamente.");
    } catch (error) {
      setError(error.message);
    }
  }

  // Cerrar formulario.
  function cerrarFormulario() {
    if (varianteEditar) {
      setVarianteEditar(null);
    } else {
      cerrarModalNuevo?.();
    }
  }

  // Búsqueda y filtros.
  const variantesFiltradas = useMemo(() => {
    return variantes.filter((variante) => {
      const texto = busqueda.toLowerCase();

      const coincideBusqueda =
        (variante.pro_nombre || "").toLowerCase().includes(texto) ||
        (variante.varp_modelo || "").toLowerCase().includes(texto) ||
        (variante.varp_referencia || "").toLowerCase().includes(texto);

      const coincideEstado = filtroEstado === "Todos" || variante.varp_estado === filtroEstado;

      const coincideProducto = filtroProducto === "Todos" || String(variante.varp_id_producto) === filtroProducto;

      return coincideBusqueda && coincideEstado && coincideProducto;
    });
  }, [variantes, busqueda, filtroEstado, filtroProducto]);

  // Paginación.
  const totalPaginas = Math.ceil(variantesFiltradas.length / variantesPorPagina);

  const indiceInicial = (paginaActual - 1) * variantesPorPagina;

  const variantesPaginadas = variantesFiltradas.slice(indiceInicial, indiceInicial + variantesPorPagina);

  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, filtroEstado, filtroProducto]);

  return (
    <section className="variants">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}

          <button type="button" className="btn btn-outline-danger btn-sm ms-3" onClick={cargarVariantes} disabled={cargando}>
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && (
        <div className="variants__filters">
          <div className="variants__search">
            <i className="bi bi-search"></i>

            <input type="text" className="form-control" placeholder="Buscar variantes..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>

          <div className="variants__filter">
            <select className="form-select" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
              <option value="Todos">Todos los estados</option>
              <option value="Activo">Activas</option>
              <option value="Inactivo">Inactivas</option>
              <option value="Descontiuado">Descontinuadas</option>
            </select>
          </div>

          <div className="variants__filter">
            <select className="form-select" value={filtroProducto} onChange={(e) => setFiltroProducto(e.target.value)}>
              <option value="Todos">Todos los productos</option>

              {productos.map((producto) => (
                <option key={producto.pro_id_producto} value={producto.pro_id_producto}>
                  {producto.pro_nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {!cargando && !error && (
        <p className="variants__results">
          Mostrando <strong>{variantesFiltradas.length}</strong> de <strong>{variantes.length}</strong> variantes
        </p>
      )}

      {cargando ? (
        <div className="variants__message">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>

          <p>Cargando variantes...</p>
        </div>
      ) : !error ? (
        <VariantsTable
          variantes={variantesPaginadas}
          onEditar={setVarianteEditar}
          onCambiarEstado={cambiarEstado}
          onEliminar={eliminar}
          hayVariantesRegistradas={variantes.length > 0}
        />
      ) : null}

      {totalPaginas > 0 && (
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mt-4">
          <span className="text-secondary small">
            Mostrando {indiceInicial + 1}–{Math.min(indiceInicial + variantesPaginadas.length, variantesFiltradas.length)} de {variantesFiltradas.length} variantes
          </span>

          {totalPaginas > 1 && (
            <nav aria-label="Paginación de variantes">
              <ul className="pagination pagination-sm mb-0 align-items-center gap-1">
                <li className={`page-item ${paginaActual === 1 ? "disabled" : ""}`}>
                  <button className="page-link rounded-circle border-0" onClick={() => setPaginaActual(paginaActual - 1)} disabled={paginaActual === 1}>
                    <i className="bi bi-chevron-left"></i>
                  </button>
                </li>

                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((pagina) => (
                  <li key={pagina} className="page-item">
                    <button
                      className="page-link rounded-circle border-0"
                      onClick={() => setPaginaActual(pagina)}
                      style={{
                        backgroundColor: paginaActual === pagina ? "#0E7490" : "transparent",
                        color: paginaActual === pagina ? "#FFFFFF" : "inherit",
                      }}
                    >
                      {pagina}
                    </button>
                  </li>
                ))}

                <li className={`page-item ${paginaActual === totalPaginas ? "disabled" : ""}`}>
                  <button className="page-link rounded-circle border-0" onClick={() => setPaginaActual(paginaActual + 1)} disabled={paginaActual === totalPaginas}>
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      )}

      {(modalNuevoAbierto || varianteEditar) && (
        <VariantsForm
          onGuardar={guardarVariante}
          onCancelar={cerrarFormulario}
          guardando={guardando}
          varianteInicial={varianteEditar}
          productos={productos}
          colores={colores}
          modoEdicion={Boolean(varianteEditar)}
        />
      )}
    </section>
  );
}
