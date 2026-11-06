import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { crearDatosIniciales } from '../data/seed.js';
import { CATALOGOS } from '../services/catalogos.js';
import { dataReducer } from './reducer.js';
import {
  validarCambioEstado, validarCatalogo, validarDetalle, validarEliminarCatalogo, validarEntrevista,
  validarDocumentos, validarEvaluacion, validarPersona, validarPostulacion, validarPostulacionPublica,
  validarPublicar, validarQuitarDetalle, validarSolicitud,
} from '../services/rules.js';
import { hoy } from '../data/seed.js';
import { buscarPor } from '../services/selectores.js';

const DataContext = createContext(null);
const CLAVE_STORAGE = 'pisys-datos-v2';
const ahora = () => new Date().toISOString().slice(0, 19);

function cargarInicial(initialData, persist) {
  if (initialData) return initialData;
  if (persist) {
    try {
      const guardado = localStorage.getItem(CLAVE_STORAGE);
      if (guardado) return JSON.parse(guardado);
    } catch { /* si falla, se usan los datos de ejemplo */ }
  }
  return crearDatosIniciales();
}

// Proveedor de datos: guarda el estado global y expone las acciones.
// Cada acción valida primero (rules.js) y devuelve { ok, error?, errores? }.
export function DataProvider({ initialData, persist = true, children }) {
  const [datos, dispatch] = useReducer(dataReducer, undefined, () => cargarInicial(initialData, persist));
  const ref = useRef(datos);
  ref.current = datos;
  // Los archivos se guardan en localStorage (límite del navegador ~5 MB): se avisa si se llena
  const [almacenamientoLleno, setAlmacenamientoLleno] = useState(false);

  useEffect(() => {
    if (!persist || initialData) return;
    try {
      localStorage.setItem(CLAVE_STORAGE, JSON.stringify(datos));
      setAlmacenamientoLleno(false);
    } catch { setAlmacenamientoLleno(true); }
  }, [datos, persist, initialData]);

  const api = useMemo(() => {
    const guardarPersona = (coleccion, idKey, campos, id) => {
      const r = validarPersona(ref.current, coleccion, idKey, campos, id ?? null);
      if (!r.ok) return r;
      dispatch(id ? { type: 'actualizar', coleccion, idKey, id, datos: r.datos } : { type: 'agregar', coleccion, idKey, datos: r.datos });
      return { ok: true };
    };
    const cambiarPublicacion = (idSolicitud, publicada) => {
      dispatch({
        type: 'actualizar', coleccion: 'solicitudes', idKey: 'id_solicitud', id: Number(idSolicitud),
        datos: { publicada, fecha_publicacion: publicada ? ahora() : null },
      });
      return { ok: true };
    };
    return {
      guardarCatalogo(tipo, valor, id = null) {
        const r = validarCatalogo(ref.current, tipo, valor, id);
        if (!r.ok) return r;
        const cfg = CATALOGOS[tipo];
        const payload = { [cfg.campo]: r.valor };
        dispatch(id
          ? { type: 'actualizar', coleccion: cfg.coleccion, idKey: cfg.idKey, id, datos: payload }
          : { type: 'agregar', coleccion: cfg.coleccion, idKey: cfg.idKey, datos: payload });
        return { ok: true };
      },
      eliminarCatalogo(tipo, id) {
        const r = validarEliminarCatalogo(ref.current, tipo, id);
        if (!r.ok) return r;
        const cfg = CATALOGOS[tipo];
        dispatch({ type: 'eliminar', coleccion: cfg.coleccion, idKey: cfg.idKey, id });
        return { ok: true };
      },
      // archivos: documentos ya leídos (services/documentos.js). Solo se usan al crear.
      guardarCandidato(campos, id = null, archivos = []) {
        if (id) return guardarPersona('candidatos', 'id_candidato', campos, id);
        const r = validarPersona(ref.current, 'candidatos', 'id_candidato', campos, null);
        if (!r.ok) return r;
        const d = validarDocumentos(archivos);
        if (!d.ok) return d;
        dispatch({ type: 'crearCandidato', datos: { ...r.datos, origen: 'Ingreso interno' }, archivos, fecha: ahora() });
        return { ok: true };
      },
      agregarDocumentos(idCandidato, archivos) {
        if (!buscarPor(ref.current.candidatos, 'id_candidato', idCandidato)) return { ok: false, error: 'El candidato no existe.' };
        const d = validarDocumentos(archivos);
        if (!d.ok) return d;
        if (!archivos?.length) return { ok: false, errores: { archivos: 'Selecciona al menos un archivo.' }, error: 'Selecciona al menos un archivo.' };
        dispatch({ type: 'agregarDocumentos', archivos, dueno: { id_candidato: Number(idCandidato) }, fecha: ahora() });
        return { ok: true };
      },
      eliminarDocumento(id) {
        dispatch({ type: 'eliminarDocumento', id: Number(id) });
        return { ok: true };
      },
      guardarEmpleado: (campos, id) => guardarPersona('empleados', 'id_empleado', campos, id),
      crearSolicitud(campos) {
        const r = validarSolicitud(ref.current, campos, hoy());
        if (!r.ok) return r;
        dispatch({
          type: 'agregar', coleccion: 'solicitudes', idKey: 'id_solicitud',
          datos: { ...r.datos, publicada: false, fecha_publicacion: null },
        });
        return { ok: true };
      },
      publicarSolicitud(idSolicitud) {
        const r = validarPublicar(ref.current, idSolicitud);
        if (!r.ok) return r;
        return cambiarPublicacion(idSolicitud, true);
      },
      despublicarSolicitud: (idSolicitud) => cambiarPublicacion(idSolicitud, false),
      // campos: { id_cargo, descripcion, requisitos }
      agregarCargo(idSolicitud, campos) {
        const r = validarDetalle(ref.current, idSolicitud, campos);
        if (!r.ok) return r;
        dispatch({ type: 'agregar', coleccion: 'detalles', idKey: 'id_detalle', datos: { id_solicitud: Number(idSolicitud), ...r.datos } });
        return { ok: true };
      },
      quitarCargo(idDetalle) {
        const r = validarQuitarDetalle(ref.current, idDetalle);
        if (!r.ok) return r;
        dispatch({ type: 'eliminar', coleccion: 'detalles', idKey: 'id_detalle', id: Number(idDetalle) });
        return { ok: true };
      },
      postular(idCandidato, idDetalle) {
        const r = validarPostulacion(ref.current, idCandidato, idDetalle);
        if (!r.ok) return r;
        dispatch({ type: 'postular', id_candidato: Number(idCandidato), id_detalle: Number(idDetalle), fecha: ahora() });
        return { ok: true };
      },
      cambiarEstado(idPostulacion, idEstado) {
        const r = validarCambioEstado(ref.current, idPostulacion, idEstado);
        if (!r.ok) return r;
        dispatch({ type: 'cambiarEstado', id_postulacion: Number(idPostulacion), id_estado: Number(idEstado), fecha: ahora() });
        return { ok: true };
      },
      programarEntrevista(campos) {
        const r = validarEntrevista(ref.current, campos, hoy());
        if (!r.ok) return r;
        dispatch({
          type: 'agregar', coleccion: 'entrevistas', idKey: 'id_entrevista',
          datos: {
            id_postulacion: Number(campos.id_postulacion),
            id_empleado: Number(campos.id_empleado),
            fecha_entrevista: campos.fecha_entrevista,
          },
        });
        return { ok: true };
      },
      // archivos: documentos de evaluación (pruebas, test psicológicos…)
      registrarEvaluacion(campos, archivos = []) {
        const r = validarEvaluacion(ref.current, campos);
        if (!r.ok) return r;
        const d = validarDocumentos(archivos);
        if (!d.ok) return d;
        dispatch({
          type: 'registrarEvaluacion', archivos, fecha: ahora(),
          datos: {
            id_entrevista: Number(campos.id_entrevista),
            id_empleado: Number(campos.id_empleado),
            calificacion: r.calificacion,
            comentarios: r.comentarios,
          },
        });
        return { ok: true };
      },
      // entrada: { persona, id_detalle, archivos, acepta }  (sitio público)
      postularPublico(entrada) {
        const r = validarPostulacionPublica(ref.current, entrada, hoy());
        if (!r.ok) return r;
        dispatch({ type: 'postularPublico', persona: r.datos, id_detalle: Number(entrada.id_detalle), archivos: entrada.archivos, fecha: ahora() });
        return { ok: true };
      },
      reiniciarDatos: () => dispatch({ type: 'reemplazar', estado: crearDatosIniciales() }),
    };
  }, []);

  const valor = useMemo(() => ({ datos, almacenamientoLleno, ...api }), [datos, almacenamientoLleno, api]);
  return <DataContext.Provider value={valor}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData debe usarse dentro de <DataProvider>');
  return ctx;
}
