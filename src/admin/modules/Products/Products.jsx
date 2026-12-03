import { useCallback, useEffect, useMemo, useState } from "react";

import { obtenerProductos, obtenerCatalogosProductos, registrarProducto, actualizarProducto, cambiarEstadoProducto, eliminarProducto } from "./productsService";

import ProductsTable from "./ProductsTable";
import ProductsForm from "./ProductsForm";
import "./Products.css";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import * as XLSX from "xlsx";
import { downloadProductsPdf } from "@/utils/ProductsPdf";

// Mostrar notificación.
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

export default function Products({ modalNuevoAbierto, cerrarModalNuevo, onExportarExcel, onExportarPDF }) {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [tipos, setTipos] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [productoEditar, setProductoEditar] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [filtroCategoria, setFiltroCategoria] = useState("Todos");
  const [filtroTipo, setFiltroTipo] = useState("Todos");

  const [paginaActual, setPaginaActual] = useState(1);

  const productosPorPagina = 10;

  // Cargar productos, categorías y tipos.
  const cargarProductos = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const [datosProductos, catalogos] = await Promise.all([obtenerProductos(), obtenerCatalogosProductos()]);

      setProductos(datosProductos);
      setCategorias(catalogos.categorias);
      setTipos(catalogos.tipos);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  // Registrar o actualizar producto.
  async function guardarProducto(producto) {
    try {
      setGuardando(true);
      setError("");

      if (productoEditar) {
        await actualizarProducto(productoEditar.pro_id_producto, producto);
      } else {
        await registrarProducto(producto);
      }

      await cargarProductos();

      if (productoEditar) {
        setProductoEditar(null);
        mostrarToast("Los datos del producto se actualizaron correctamente.");
      } else {
        cerrarModalNuevo?.();
        mostrarToast("El producto se registró correctamente.");
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setGuardando(false);
    }
  }

  // Cambiar estado del producto.
  async function cambiarEstado(producto) {
    if (producto.pro_estado === "Descontinuado") return;

    const estaInactivo = producto.pro_estado === "Inactivo";

    const nuevoEstado = estaInactivo ? "Activo" : "Inactivo";

    const accion = estaInactivo ? "activar" : "desactivar";

    const resultado = await Swal.fire({
      title: `¿${estaInactivo ? "Activar" : "Desactivar"} producto?`,
      text: `¿Deseas ${accion} ${producto.pro_nombre}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: `Sí, ${accion}`,
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: `btn ${estaInactivo ? "btn-success" : "btn-danger"} px-3`,
        cancelButton: "btn btn-secondary px-3 me-2",
      },
    });

    if (!resultado.isConfirmed) return;

    try {
      setError("");

      await cambiarEstadoProducto(producto.pro_id_producto, nuevoEstado);

      await cargarProductos();

      mostrarToast(estaInactivo ? "El producto se activó correctamente." : "El producto se desactivó correctamente.");
    } catch (error) {
      setError(error.message);
    }
  }

  // Eliminar producto.
  async function eliminar(producto) {
    const resultado = await Swal.fire({
      title: "¿Eliminar producto?",
      text: `¿Estás seguro de que deseas eliminar ${producto.pro_nombre}? Esta acción no se puede deshacer.`,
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
      setError("");

      await eliminarProducto(producto.pro_id_producto);

      await cargarProductos();

      mostrarToast("El producto se eliminó correctamente.");
    } catch (error) {
      setError(error.message);
    }
  }

  // Cerrar formulario.
  function cerrarFormulario() {
    if (productoEditar) {
      setProductoEditar(null);
    } else {
      cerrarModalNuevo?.();
    }
  }

  // Aplicar búsqueda y filtros.
  const productosFiltrados = useMemo(() => {
    return productos.filter((producto) => {
      const texto = busqueda.toLowerCase();

      const coincideBusqueda =
        producto.pro_nombre.toLowerCase().includes(texto) ||
        producto.pro_detalle.toLowerCase().includes(texto) ||
        (producto.cat_nombre || "").toLowerCase().includes(texto) ||
        (producto.tpro_nombre || "").toLowerCase().includes(texto);

      const coincideEstado = filtroEstado === "Todos" || producto.pro_estado === filtroEstado;

      const coincideCategoria = filtroCategoria === "Todos" || String(producto.pro_id_categoria) === filtroCategoria;

      const coincideTipo = filtroTipo === "Todos" || String(producto.pro_id_tipo) === filtroTipo;

      return coincideBusqueda && coincideEstado && coincideCategoria && coincideTipo;
    });
  }, [productos, busqueda, filtroEstado, filtroCategoria, filtroTipo]);

  // Paginación.
  const totalPaginas = Math.ceil(productosFiltrados.length / productosPorPagina);

  const indiceInicial = (paginaActual - 1) * productosPorPagina;

  const productosPaginados = productosFiltrados.slice(indiceInicial, indiceInicial + productosPorPagina);

  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, filtroEstado, filtroCategoria, filtroTipo]);

  // Exportar a Excel.
  const exportarExcel = () => {
    const datos = productosFiltrados.map((producto) => ({
      ID: producto.pro_id_producto,
      Nombre: producto.pro_nombre,
      Categoría: producto.cat_nombre,
      Tipo: producto.tpro_nombre,
      Detalle: producto.pro_detalle,
      Estado: producto.pro_estado,
    }));

    const hoja = XLSX.utils.json_to_sheet(datos);
    const libro = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(libro, hoja, "Productos");

    XLSX.writeFile(libro, "Productos_FILUMCOAT.xlsx");
  };

  // Exportar a PDF.
  const exportarPDF = async () => {
    try {
      await downloadProductsPdf({
        productos: productosFiltrados,
      });
    } catch (error) {
      console.error("Error al exportar productos a PDF:", error);

      Swal.fire({
        icon: "error",
        title: "Error al exportar",
        text: "No fue posible generar el PDF de productos.",
      });
    }
  };

  useEffect(() => {
    onExportarExcel?.(() => exportarExcel);
    onExportarPDF?.(() => exportarPDF);
  }, [onExportarExcel, onExportarPDF, productosFiltrados]);

  return (
    <section className="products">
      {/* Mensajes de error */}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}

          <button type="button" className="btn btn-outline-danger btn-sm ms-3" onClick={cargarProductos} disabled={cargando}>
            Reintentar
          </button>
        </div>
      )}

      {/* Búsqueda y filtros */}
      {!cargando && !error && (
        <div className="products__filters">
          <div className="products__search">
            <i className="bi bi-search"></i>

            <input type="text" className="form-control" placeholder="Buscar productos..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>

          <div className="products__filter">
            <select className="form-select" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
              <option value="Todos">Todos los estados</option>
              <option value="Activo">Activos</option>
              <option value="Inactivo">Inactivos</option>
              <option value="Descontinuado">Descontinuados</option>
            </select>
          </div>

          <div className="products__filter">
            <select className="form-select" value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
              <option value="Todos">Todas las categorías</option>

              {categorias.map((categoria) => (
                <option key={categoria.cat_id_categoria} value={categoria.cat_id_categoria}>
                  {categoria.cat_nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="products__filter">
            <select className="form-select" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
              <option value="Todos">Todos los tipos</option>

              {tipos.map((tipo) => (
                <option key={tipo.tpro_id_tipo} value={tipo.tpro_id_tipo}>
                  {tipo.tpro_nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Cantidad de resultados */}
      {!cargando && !error && (
        <p className="products__results">
          Mostrando <strong>{productosFiltrados.length}</strong> de <strong>{productos.length}</strong> productos
        </p>
      )}

      {/* Tabla */}
      {cargando ? (
        <div className="products__message">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>

          <p>Cargando productos...</p>
        </div>
      ) : !error ? (
        <ProductsTable
          productos={productosPaginados}
          onEditar={setProductoEditar}
          onCambiarEstado={cambiarEstado}
          onEliminar={eliminar}
          hayProductosRegistrados={productos.length > 0}
        />
      ) : null}

      {/* Paginación */}
      {totalPaginas > 0 && (
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mt-4">
          <span className="text-secondary small">
            Mostrando {indiceInicial + 1}–{Math.min(indiceInicial + productosPaginados.length, productosFiltrados.length)} de {productosFiltrados.length} productos
          </span>

          {totalPaginas > 1 && (
            <nav aria-label="Paginación de productos">
              <ul className="pagination pagination-sm mb-0 align-items-center gap-1">
                <li className={`page-item ${paginaActual === 1 ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link rounded-circle border-0"
                    onClick={() => setPaginaActual(paginaActual - 1)}
                    disabled={paginaActual === 1}
                    aria-label="Página anterior"
                  >
                    <i className="bi bi-chevron-left"></i>
                  </button>
                </li>

                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((pagina) => (
                  <li key={pagina} className="page-item">
                    <button
                      type="button"
                      className="page-link rounded-circle border-0"
                      onClick={() => setPaginaActual(pagina)}
                      style={{
                        backgroundColor: paginaActual === pagina ? "#0E7490" : "transparent",
                        color: paginaActual === pagina ? "#FFFFFF" : "inherit",
                        width: "32px",
                        height: "32px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      aria-current={paginaActual === pagina ? "page" : undefined}
                    >
                      {pagina}
                    </button>
                  </li>
                ))}

                <li className={`page-item ${paginaActual === totalPaginas ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link rounded-circle border-0"
                    onClick={() => setPaginaActual(paginaActual + 1)}
                    disabled={paginaActual === totalPaginas}
                    aria-label="Página siguiente"
                  >
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      )}

      {/* Formulario */}
      {(modalNuevoAbierto || productoEditar) && (
        <ProductsForm
          onGuardar={guardarProducto}
          onCancelar={cerrarFormulario}
          guardando={guardando}
          productoInicial={productoEditar}
          categorias={categorias}
          tipos={tipos}
          modoEdicion={Boolean(productoEditar)}
        />
      )}
    </section>
  );
}
