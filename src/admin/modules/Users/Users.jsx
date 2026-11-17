import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";

import UsersForm from "./UsersForm";
import UsersTable from "./UsersTable";
import "./UsersForm.css";

import { obtenerUsuarios, obtenerUsuario, obtenerCatalogosUsuarios, crearUsuario, actualizarUsuario, actualizarEstadoUsuario } from "./usersService";

const USUARIOS_POR_PAGINA = 10;

function Users({ modalNuevoAbierto, cerrarModalNuevo }) {
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permisos, setPermisos] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");

  const [paginaActual, setPaginaActual] = useState(1);

  // Consultar usuarios y catálogos.
  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);

      const [respuestaUsuarios, respuestaCatalogos] = await Promise.all([obtenerUsuarios(), obtenerCatalogosUsuarios()]);

      setUsuarios(Array.isArray(respuestaUsuarios) ? respuestaUsuarios : respuestaUsuarios.usuarios || []);

      setRoles(respuestaCatalogos.roles || []);
      setPermisos(respuestaCatalogos.permisos || []);
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Volver a la primera página cuando cambien los filtros.
  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, filtroRol, filtroEstado]);

  // Abrir formulario para crear.
  const abrirFormulario = useCallback(() => {
    setUsuarioSeleccionado(null);
    setMostrarFormulario(true);
  }, []);

  useEffect(() => {
    if (modalNuevoAbierto) {
      abrirFormulario();
      cerrarModalNuevo();
    }
  }, [modalNuevoAbierto, cerrarModalNuevo, abrirFormulario]);

  // Abrir formulario para editar.
  async function editarUsuario(usuario) {
    try {
      const respuesta = await obtenerUsuario(usuario.usu_id_usuario);

      setUsuarioSeleccionado(respuesta.usuario || respuesta);
      setMostrarFormulario(true);
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  }

  // Cerrar formulario.
  function cerrarFormulario() {
    if (guardando) return;

    setMostrarFormulario(false);
    setUsuarioSeleccionado(null);
  }

  // Registrar o actualizar.
  async function guardarUsuario(datos) {
    try {
      setGuardando(true);

      if (usuarioSeleccionado) {
        await actualizarUsuario(usuarioSeleccionado.usu_id_usuario, datos);

        await Swal.fire("¡Actualizado!", "Los datos del usuario fueron actualizados.", "success");
      } else {
        await crearUsuario(datos);

        await Swal.fire("¡Registrado!", "El usuario fue registrado correctamente.", "success");
      }

      setMostrarFormulario(false);
      setUsuarioSeleccionado(null);
      setPaginaActual(1);

      await cargarDatos();
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setGuardando(false);
    }
  }

  // Activar o deshabilitar usuario.
  async function cambiarEstado(usuario) {
    const estaActivo = usuario.usu_estado === "Activo";
    const nuevoEstado = estaActivo ? "Inactivo" : "Activo";

    const confirmacion = await Swal.fire({
      title: estaActivo ? "¿Deshabilitar usuario?" : "¿Activar usuario?",
      text: `El usuario ${usuario.usu_nombre} cambiará a estado ${nuevoEstado}.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, continuar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: estaActivo ? "#dc2626" : "#059669",
    });

    if (!confirmacion.isConfirmed) return;

    try {
      await actualizarEstadoUsuario(usuario.usu_id_usuario, nuevoEstado);

      await Swal.fire("¡Listo!", `El usuario ahora está ${nuevoEstado.toLowerCase()}.`, "success");

      await cargarDatos();
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  }

  // Filtrar usuarios.
  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter((usuario) => {
      const termino = busqueda.toLowerCase();

      const coincideBusqueda =
        usuario.usu_nombre?.toLowerCase().includes(termino) || usuario.usu_usuario?.toLowerCase().includes(termino) || usuario.usu_correo?.toLowerCase().includes(termino);

      const coincideRol = !filtroRol || String(usuario.usu_id_rol) === filtroRol;

      const coincideEstado = !filtroEstado || usuario.usu_estado === filtroEstado;

      return coincideBusqueda && coincideRol && coincideEstado;
    });
  }, [usuarios, busqueda, filtroRol, filtroEstado]);

  // Calcular las páginas y los usuarios que se mostrarán.
  const totalPaginas = Math.max(1, Math.ceil(usuariosFiltrados.length / USUARIOS_POR_PAGINA));

  // Si los resultados disminuyen, evitar quedar en una página inexistente.
  useEffect(() => {
    if (paginaActual > totalPaginas) {
      setPaginaActual(totalPaginas);
    }
  }, [paginaActual, totalPaginas]);

  const usuariosPaginados = useMemo(() => {
    const indiceInicial = (paginaActual - 1) * USUARIOS_POR_PAGINA;

    return usuariosFiltrados.slice(indiceInicial, indiceInicial + USUARIOS_POR_PAGINA);
  }, [usuariosFiltrados, paginaActual]);

  return (
    <div className="container-fluid px-0">
      <div className="row g-3 mb-3">
        <div className="col-lg-6">
          <div className="input-group">
            <span className="input-group-text bg-white">
              <i className="bi bi-search"></i>
            </span>

            <input type="search" className="form-control" placeholder="Buscar por nombre, usuario o correo..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>
        </div>

        <div className="col-md-6 col-lg-3">
          <select className="form-select" value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)}>
            <option value="">Todos los roles</option>

            {roles.map((rol) => (
              <option key={rol.rol_id_rol} value={rol.rol_id_rol}>
                {rol.rol_nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-6 col-lg-3">
          <select className="form-select" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
            <option value="">Todos los estados</option>
            <option value="Activo">Activo</option>
            <option value="Inactivo">Inactivo</option>
            <option value="Deshabilitado">Deshabilitado</option>
          </select>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0">Usuarios registrados</h6>

            <span className="badge bg-secondary-subtle text-secondary-emphasis">{usuariosFiltrados.length} usuarios</span>
          </div>

          <UsersTable
            usuarios={usuariosPaginados}
            cargando={cargando}
            onEditar={editarUsuario}
            onCambiarEstado={cambiarEstado}
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            totalUsuarios={usuariosFiltrados.length}
            onCambiarPagina={setPaginaActual}
          />
        </div>
      </div>

      {mostrarFormulario && (
        <UsersForm usuarioInicial={usuarioSeleccionado} roles={roles} permisos={permisos} onGuardar={guardarUsuario} onCancelar={cerrarFormulario} guardando={guardando} />
      )}
    </div>
  );
}

export default Users;
