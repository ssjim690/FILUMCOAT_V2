import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import "./Sevices.css";

import {
  obtenerServicios,
  registrarServicio,
  actualizarServicio,
  eliminarServicio,
} from "./servicesService";

const DIRIGIDO_A = [
  "Empresas",
  "Mayoristas",
  "Clientes",
  "Publico general",
];

const ESTADOS = ["Activo", "Inactivo"];

const formatoFecha = (fecha) => {
  if (!fecha) return "Sin fecha";

  const fechaLimpia = String(fecha).slice(0, 10);
  const [anio, mes, dia] = fechaLimpia.split("-");

  if (!anio || !mes || !dia) return "Sin fecha";

  return new Date(
    Number(anio),
    Number(mes) - 1,
    Number(dia)
  ).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const vacio = {
  nombre: "",
  detalle: "",
  imagen: "",
  archivoImagen: null,
  dirigidoA: DIRIGIDO_A[0],
  estado: ESTADOS[0],
};

/* ---------- Iconos ---------- */
const Svg = ({ children, size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const IcoSearch = () => (
  <Svg>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </Svg>
);

const IcoDownload = () => (
  <Svg size={18}>
    <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
  </Svg>
);

const IcoExcel = () => (
  <Svg size={18}>
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4M9.5 11l5 6M14.5 11l-5 6" />
  </Svg>
);

const IcoPdf = () => (
  <Svg size={18}>
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4M9 17c1.5-1 3-3.5 3-6 0 2 1.5 4 3.5 5-2 0-4.5.3-6.5 1z" />
  </Svg>
);

const IcoEdit = () => (
  <Svg size={16}>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
    <path d="M13.5 6.5l4 4" />
  </Svg>
);

const IcoTrash = () => (
  <Svg size={16}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
  </Svg>
);

const IcoClose = () => (
  <Svg size={24}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

const IcoCheck = () => (
  <Svg size={16}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);

const IcoBox = () => (
  <Svg size={16}>
    <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
    <path d="M3 8l9 5 9-5M12 13v8" />
  </Svg>
);

/* Busca (o crea) el contenedor del botón Exportar junto a "Nueva acción".
   No hace falta tocar el componente padre. */
const buscarSlotExportar = () => {
  const existente = document.getElementById("acciones-exportar");
  if (existente) {
    return {
      slot: existente,
      creado: false,
      referencia: existente.nextElementSibling,
    };
  }

  const boton = Array.from(
    document.querySelectorAll("button, a, [role='button']")
  ).find((el) => {
    const t = (el.textContent || "").trim().toLowerCase();
    return t.includes("nueva acción") || t.includes("nueva accion");
  });

  if (!boton || !boton.parentNode) return null;

  const padre = boton.parentNode;
  const slot = document.createElement("div");
  slot.id = "acciones-exportar";
  slot.style.display = "flex";
  slot.style.alignItems = "center";
  slot.style.flex = "0 0 auto";
  slot.style.marginLeft = "auto"; // empuja Exportar + Nueva acción a la derecha

  padre.insertBefore(slot, boton);

  // Asegurar que "Exportar" y "Nueva acción" queden en fila.
  if (window.getComputedStyle(padre).display !== "flex") {
    padre.style.display = "flex";
    padre.style.alignItems = "center";
  }
  // Separación entre Exportar y Nueva acción.
  const gapPadre = parseFloat(window.getComputedStyle(padre).columnGap) || 0;
  slot.style.marginRight = gapPadre ? "0" : "12px";

  return { slot, creado: true, referencia: boton };
};

/* Copia el alto del botón "Nueva acción" al botón Exportar. */
const igualarTamano = (slot, referencia) => {
  if (!slot || !referencia) return () => {};

  const medir = () => {
    const r = referencia.getBoundingClientRect();
    if (r.height) slot.style.setProperty("--fc-btn-h", `${r.height}px`);
  };

  medir();

  let obs = null;
  if (typeof ResizeObserver !== "undefined") {
    obs = new ResizeObserver(medir);
    obs.observe(referencia);
  }
  window.addEventListener("resize", medir);

  return () => {
    if (obs) obs.disconnect();
    window.removeEventListener("resize", medir);
  };
};

export default function Servicios({ solicitudNuevo = 0 }) {
  const [servicios, setServicios] = useState([]);
  const [modal, setModal] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [error, setError] = useState("");
  const [errorCarga, setErrorCarga] = useState("");
  const [cargando, setCargando] = useState(true);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("");
  const [menuExportar, setMenuExportar] = useState(false);

  const [slotExportar, setSlotExportar] = useState(null);
  const [slotListo, setSlotListo] = useState(false);

  const menuRef = useRef(null);

  // Ubicar el botón Exportar en el encabezado.
  useEffect(() => {
    let intentos = 0;
    let temporizador;
    let creado = null;
    let cancelado = false;
    let limpiarTamano = () => {};

    const intentar = () => {
      if (cancelado) return;

      const r = buscarSlotExportar();

      if (r) {
        if (r.creado) creado = r.slot;
        limpiarTamano = igualarTamano(r.slot, r.referencia);
        setSlotExportar(r.slot);
        setSlotListo(true);
        return;
      }

      intentos += 1;

      if (intentos < 10) {
        temporizador = setTimeout(intentar, 100);
      } else {
        setSlotListo(true); // sin encabezado: se usa el respaldo
      }
    };

    intentar();

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
      limpiarTamano();
      if (creado && creado.parentNode) creado.parentNode.removeChild(creado);
    };
  }, []);

  // Consultar servicios de MariaDB.
  useEffect(() => {
    const cargarServicios = async () => {
      try {
        setCargando(true);
        setErrorCarga("");

        const datos = await obtenerServicios();
        setServicios(datos);
      } catch (error) {
        console.error("Error al cargar los servicios:", error);
        setErrorCarga("No fue posible cargar los servicios.");
      } finally {
        setCargando(false);
      }
    };

    cargarServicios();
  }, []);

  // Abrir modal desde el componente padre.
  useEffect(() => {
    if (solicitudNuevo > 0) {
      setError("");
      setModal({
        modo: "crear",
        datos: { ...vacio },
      });
    }
  }, [solicitudNuevo]);

  // Abrir modal desde botones Nueva acción.
  useEffect(() => {
    const alClic = (e) => {
      const boton = e.target.closest?.("button, a, [role='button']");
      if (!boton) return;

      const texto = (boton.textContent || "").trim().toLowerCase();

      if (
        texto.includes("nueva acción") ||
        texto.includes("nueva accion")
      ) {
        setError("");
        setModal({
          modo: "crear",
          datos: { ...vacio },
        });
      }
    };

    document.addEventListener("click", alClic);

    return () => document.removeEventListener("click", alClic);
  }, []);

  // Cerrar menú al hacer clic fuera.
  useEffect(() => {
    const fuera = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuExportar(false);
      }
    };

    document.addEventListener("mousedown", fuera);

    return () => document.removeEventListener("mousedown", fuera);
  }, []);

  // Cerrar modal con Escape.
  useEffect(() => {
    if (!modal && !aEliminar) return;

    const tecla = (e) => {
      if (e.key === "Escape") {
        setModal(null);
        setAEliminar(null);
        setError("");
      }
    };

    document.addEventListener("keydown", tecla);

    return () => document.removeEventListener("keydown", tecla);
  }, [modal, aEliminar]);

  // Búsqueda y filtros.
  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    return servicios.filter(
      (s) =>
        (!q ||
          s.nombre.toLowerCase().includes(q) ||
          s.detalle.toLowerCase().includes(q) ||
          String(s.id).includes(q)) &&
        (!filtroEstado || s.estado === filtroEstado) &&
        (!filtroTipo || s.dirigidoA === filtroTipo)
    );
  }, [servicios, busqueda, filtroEstado, filtroTipo]);

  // Abrir modal para editar.
  const abrirEditar = (s) => {
    setError("");

    setModal({
      modo: "editar",
      datos: {
        ...s,
        archivoImagen: null,
      },
    });
  };

  // Cambiar un dato del formulario.
  const cambiar = (campo, valor) => {
    setModal((m) => ({
      ...m,
      datos: {
        ...m.datos,
        [campo]: valor,
      },
    }));
  };

  // Seleccionar imagen.
  const subirImagen = (e) => {
    const archivo = e.target.files?.[0];

    if (!archivo) return;

    const tiposPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!tiposPermitidos.includes(archivo.type)) {
      setError("Solo se permiten imágenes JPG, PNG, WEBP o GIF.");
      e.target.value = "";
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setError("La imagen no puede superar los 5 MB.");
      e.target.value = "";
      return;
    }

    const lector = new FileReader();

    lector.onload = () => {
      setModal((m) => ({
        ...m,
        datos: {
          ...m.datos,
          imagen: lector.result,
          archivoImagen: archivo,
        },
      }));

      setError("");
    };

    lector.onerror = () => {
      setError("No fue posible cargar la imagen.");
    };

    lector.readAsDataURL(archivo);
  };

  // Registrar o actualizar servicio en MariaDB.
  const guardar = async (e) => {
    e.preventDefault();

    const d = modal.datos;

    if (!d.nombre.trim() || !d.detalle.trim()) {
      setError("Completa el nombre y el detalle del servicio.");
      return;
    }

    try {
      if (modal.modo === "crear") {
        await registrarServicio(d);
      } else {
        await actualizarServicio(d.id, d);
      }

      // Actualizar la tabla consultando nuevamente MariaDB.
      const datos = await obtenerServicios();
      setServicios(datos);

      setError("");
      setModal(null);
    } catch (error) {
      console.error("Error al guardar el servicio:", error);

      setError(
        error.message || "No fue posible guardar el servicio."
      );
    }
  };

  // Eliminar servicio de MariaDB.
  const eliminar = async () => {
    if (!aEliminar) return;

    try {
      await eliminarServicio(aEliminar.id);

      const datos = await obtenerServicios();
      setServicios(datos);

      setAEliminar(null);
      setError("");
    } catch (error) {
      console.error("Error al eliminar el servicio:", error);

      setError(
        error.message || "No fue posible eliminar el servicio."
      );
    }
  };

  // Exportar servicios a Excel.
  const exportarExcel = () => {
    if (visibles.length === 0) {
      window.alert("No hay servicios para exportar.");
      setMenuExportar(false);
      return;
    }

    const datos = visibles.map((s) => ({
      ID: s.id,
      Nombre: s.nombre,
      Detalle: s.detalle,
      "Dirigido a": s.dirigidoA,
      Estado: s.estado,
      "Fecha de registro": formatoFecha(s.fecha),
    }));

    // Crear la hoja de Excel.
    const hoja = XLSX.utils.json_to_sheet(datos);

    // Ajustar el ancho de las columnas.
    hoja["!cols"] = [
      { wch: 8 },
      { wch: 30 },
      { wch: 55 },
      { wch: 22 },
      { wch: 15 },
      { wch: 22 },
    ];

    // Crear el libro de Excel.
    const libro = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(libro, hoja, "Servicios");

    // Descargar archivo.
    XLSX.writeFile(libro, "servicios.xlsx");

    setMenuExportar(false);
  };

  // Exportar servicios a PDF.
  const exportarPDF = () => {
    if (visibles.length === 0) {
      window.alert("No hay servicios para exportar.");
      setMenuExportar(false);
      return;
    }

    const documento = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    // Título del documento.
    documento.setFontSize(18);
    documento.text("Listado de servicios", 14, 16);

    // Fecha de exportación.
    documento.setFontSize(10);
    documento.text(
      `Fecha de exportación: ${new Date().toLocaleDateString("es-CO")}`,
      14,
      23
    );

    // Crear la tabla del PDF.
    autoTable(documento, {
      startY: 30,

      head: [[
        "ID",
        "Nombre",
        "Detalle",
        "Dirigido a",
        "Estado",
        "Fecha de registro",
      ]],

      body: visibles.map((s) => [
        s.id,
        s.nombre,
        s.detalle,
        s.dirigidoA,
        s.estado,
        formatoFecha(s.fecha),
      ]),

      theme: "grid",

      styles: {
        fontSize: 8,
        cellPadding: 3,
        overflow: "linebreak",
      },

      headStyles: {
        fillColor: [14, 116, 144],
        textColor: 255,
        fontStyle: "bold",
      },

      alternateRowStyles: {
        fillColor: [240, 245, 246],
      },

      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 35 },
        2: { cellWidth: 85 },
        3: { cellWidth: 35 },
        4: { cellWidth: 25 },
        5: { cellWidth: 35 },
      },
    });

    // Descargar archivo.
    documento.save("servicios.pdf");

    setMenuExportar(false);
  };

  // Botón Exportar (mismo estilo y ubicación que en Clientes).
  const botonExportar = (
    <div className="fc-menu" ref={menuRef}>
      <button
        type="button"
        className="fc-btn fc-btn-export"
        onClick={() => setMenuExportar((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={menuExportar}
      >
        <IcoDownload /> Exportar <span className="fc-caret" />
      </button>

      {menuExportar && (
        <div className="fc-menu-list" role="menu">
          <button type="button" role="menuitem" onClick={exportarExcel}>
            <IcoExcel /> Exportar a Excel
          </button>

          <button type="button" role="menuitem" onClick={exportarPDF}>
            <IcoPdf /> Exportar a PDF
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="fc">
      {/* Exportar en el encabezado, a la izquierda de "Nueva acción" */}
      {slotExportar && createPortal(botonExportar, slotExportar)}

      {/* Respaldo si no se encontró el encabezado */}
      {slotListo && !slotExportar && (
        <div className="fc-export-respaldo">{botonExportar}</div>
      )}

      {/* Filtros */}
      <div className="fc-filters">
        <label className="fc-search">
          <IcoSearch />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar servicios..."
          />
        </label>

        <select
          className="fc-select"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {ESTADOS.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>

        <select
          className="fc-select"
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
        >
          <option value="">Todos los tipos</option>
          {DIRIGIDO_A.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>

      {cargando && (
        <p className="fc-count">Cargando servicios...</p>
      )}

      {errorCarga && (
        <p className="fc-error" role="alert">
          {errorCarga}
        </p>
      )}

      <p className="fc-count">
        Mostrando <b>{visibles.length}</b> de{" "}
        <b>{servicios.length}</b> servicios
      </p>

      {/* Tabla */}
      {cargando ? null : visibles.length === 0 ? (
        <div className="fc-empty">
          {errorCarga
            ? "No se pudieron mostrar los servicios."
            : servicios.length === 0
              ? <>Aún no hay servicios. Usa <b>Nueva acción</b> para agregar el primero.</>
              : "Ningún servicio coincide con los filtros."}
        </div>
      ) : (
        <div className="fc-scroll">
          <table className="fc-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Imagen</th>
                <th>Nombre</th>
                <th>Detalle</th>
                <th>Dirigido a</th>
                <th>Estado</th>
                <th>Fecha de registro</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {visibles.map((s) => (
                <tr key={s.id}>
                  <td className="fc-id">{s.id}</td>

                  <td>
                    {s.imagen ? (
                      <img
                        className="fc-thumb"
                        src={s.imagen}
                        alt={s.nombre}
                      />
                    ) : (
                      <span className="fc-thumb fc-thumb-vacia">
                        Sin imagen
                      </span>
                    )}
                  </td>

                  <td className="fc-strong">{s.nombre}</td>
                  <td className="fc-detalle">
                    <div className="fc-detalle-txt" title={s.detalle}>
                      {s.detalle}
                    </div>
                  </td>

                  <td>
                    <span className="fc-tag">{s.dirigidoA}</span>
                  </td>

                  <td>
                    <span
                      className={`fc-estado ${
                        s.estado === "Activo" ? "on" : "off"
                      }`}
                    >
                      {s.estado}
                    </span>
                  </td>

                  <td>{formatoFecha(s.fecha)}</td>

                  <td>
                    <div className="fc-row-actions">
                      <button
                        type="button"
                        className="fc-icon-btn"
                        onClick={() => abrirEditar(s)}
                        aria-label={`Editar ${s.nombre}`}
                        title="Editar"
                      >
                        <IcoEdit />
                      </button>

                      <button
                        type="button"
                        className="fc-icon-btn fc-icon-btn-danger"
                        onClick={() => {
                          setError("");
                          setAEliminar(s);
                        }}
                        aria-label={`Eliminar ${s.nombre}`}
                        title="Eliminar"
                      >
                        <IcoTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal crear / editar */}
      {modal &&
        createPortal(
          <div
            className="fc-overlay"
            onMouseDown={() => setModal(null)}
          >
            <form
              className="fc-modal"
              onMouseDown={(e) => e.stopPropagation()}
              onSubmit={guardar}
              role="dialog"
              aria-modal="true"
              aria-labelledby="fc-modal-titulo"
            >
              <div className="fc-modal-head">
                <div>
                  <span className="fc-eyebrow fc-eyebrow-dark">
                    <IcoBox /> Gestión de servicios
                  </span>

                  <h3 id="fc-modal-titulo">
                    {modal.modo === "crear"
                      ? "Nuevo servicio"
                      : "Editar servicio"}
                  </h3>

                  <p className="fc-lead">
                    {modal.modo === "crear"
                      ? "Completa la información para registrar un servicio."
                      : "Actualiza la información del servicio."}
                  </p>
                </div>

                <button
                  type="button"
                  className="fc-close"
                  onClick={() => setModal(null)}
                  aria-label="Cerrar"
                >
                  <IcoClose />
                </button>
              </div>

              <div className="fc-modal-body">
                <div className="fc-grid">
                  {modal.modo === "editar" && (
                    <>
                      <label>
                        ID
                        <input value={modal.datos.id} disabled />
                      </label>

                      <label>
                        Fecha de registro
                        <input
                          value={formatoFecha(modal.datos.fecha)}
                          disabled
                        />
                      </label>
                    </>
                  )}

                  <label>
                    Dirigido a
                    <select
                      value={modal.datos.dirigidoA}
                      onChange={(e) =>
                        cambiar("dirigidoA", e.target.value)
                      }
                    >
                      {DIRIGIDO_A.map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Estado
                    <select
                      value={modal.datos.estado}
                      onChange={(e) =>
                        cambiar("estado", e.target.value)
                      }
                    >
                      {ESTADOS.map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  </label>

                  <label className="fc-full">
                    Nombre del servicio
                    <input
                      value={modal.datos.nombre}
                      onChange={(e) =>
                        cambiar("nombre", e.target.value)
                      }
                      placeholder="Ej. Recubrimiento industrial"
                      autoFocus
                    />
                  </label>

                  <label className="fc-full">
                    Detalle
                    <textarea
                      rows={5}
                      value={modal.datos.detalle}
                      onChange={(e) =>
                        cambiar("detalle", e.target.value)
                      }
                      placeholder="Describe brevemente el servicio"
                    />
                  </label>

                  <label className="fc-full">
                    Imagen
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={subirImagen}
                    />
                  </label>

                  {modal.datos.imagen && (
                    <img
                      className="fc-preview fc-full"
                      src={modal.datos.imagen}
                      alt="Vista previa"
                    />
                  )}
                </div>

                {error && (
                  <p className="fc-error" role="alert">
                    {error}
                  </p>
                )}
              </div>

              <div className="fc-modal-foot">
                <button
                  type="button"
                  className="fc-btn fc-btn-cancel"
                  onClick={() => setModal(null)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="fc-btn fc-btn-dark fc-btn-lg"
                >
                  <IcoCheck />
                  {modal.modo === "crear"
                    ? "Guardar servicio"
                    : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Confirmar eliminación */}
      {aEliminar &&
        createPortal(
          <div
            className="fc-overlay"
            onMouseDown={() => {
              setAEliminar(null);
              setError("");
            }}
          >
            <div
              className="fc-modal fc-modal-sm"
              onMouseDown={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-modal="true"
            >
              <div className="fc-modal-head">
                <div>
                  <h3>Eliminar servicio</h3>
                  <p className="fc-lead">
                    Vas a eliminar <b>{aEliminar.nombre}</b> (
                    {aEliminar.id}). Esta acción no se puede deshacer.
                  </p>
                </div>
              </div>

              {error && (
                <div className="fc-modal-body">
                  <p className="fc-error" role="alert">
                    {error}
                  </p>
                </div>
              )}

              <div className="fc-modal-foot">
                <button
                  type="button"
                  className="fc-btn fc-btn-cancel"
                  onClick={() => {
                    setAEliminar(null);
                    setError("");
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="fc-btn fc-btn-red fc-btn-lg"
                  onClick={eliminar}
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}