// Reglas de negocio y validaciones (criterios de aceptación del informe).
// Son funciones PURAS: reciben los datos y devuelven { ok, error?, errores? }.
// Así se pueden probar fácilmente con Vitest sin necesidad de renderizar nada.
import { CATALOGOS } from './catalogos.js';
import { buscarPor, estadoActual } from './selectores.js';
import { CATEGORIA_CV, EXTENSIONES, MAX_BYTES, extensionDe } from './documentos.js';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const TELEFONO_RE = /^\+?[\d\s-]{6,20}$/;

export const normalizar = (s) => String(s ?? '').trim().toLowerCase();
export const esEmailValido = (email) => EMAIL_RE.test(String(email ?? '').trim());

const resultado = (errores, extra = {}) => {
  const claves = Object.keys(errores);
  return claves.length
    ? { ok: false, errores, error: errores[claves[0]] }
    : { ok: true, ...extra };
};
const falla = (campo, mensaje) => resultado({ [campo]: mensaje });

// ---------- Catálogos (RF-01, RF-02, RF-03) ----------
export function validarCatalogo(datos, tipo, valor, idActual = null) {
  const cfg = CATALOGOS[tipo];
  const v = String(valor ?? '').trim();
  if (!v) return falla('nombre', 'El nombre es obligatorio.');
  if (v.length > cfg.max) return falla('nombre', `El nombre no puede superar los ${cfg.max} caracteres.`);
  const repetido = datos[cfg.coleccion].some((x) => normalizar(x[cfg.campo]) === normalizar(v) && x[cfg.idKey] !== idActual);
  if (repetido) return falla('nombre', 'Ya existe un registro con ese nombre.');
  return resultado({}, { valor: v });
}

export function validarEliminarCatalogo(datos, tipo, id) {
  const cfg = CATALOGOS[tipo];
  return cfg.enUso(datos, id) ? falla('nombre', cfg.mensajeUso) : resultado({});
}

// ---------- Candidatos y empleados (RF-04, RF-05, RF-07, RF-09, RF-10) ----------
export function validarPersona(datos, coleccion, idKey, campos, idActual = null, { ignorarDuplicado = false } = {}) {
  const errores = {};
  const limpio = {
    nombre: String(campos.nombre ?? '').trim(),
    apellido: String(campos.apellido ?? '').trim(),
    telefono: String(campos.telefono ?? '').trim(),
    email: String(campos.email ?? '').trim(),
    direccion: String(campos.direccion ?? '').trim(),
  };
  if (!limpio.nombre) errores.nombre = 'El nombre es obligatorio.';
  else if (limpio.nombre.length > 100) errores.nombre = 'El nombre no puede superar los 100 caracteres.';
  if (!limpio.apellido) errores.apellido = 'El apellido es obligatorio.';
  else if (limpio.apellido.length > 100) errores.apellido = 'El apellido no puede superar los 100 caracteres.';
  if (!limpio.email) errores.email = 'El email es obligatorio.';
  else if (!esEmailValido(limpio.email)) errores.email = 'El formato del email no es válido.';
  else if (!ignorarDuplicado) {
    const dup = datos[coleccion].find((x) => normalizar(x.email) === normalizar(limpio.email) && x[idKey] !== idActual);
    if (dup) errores.email = `Ya existe un registro con ese email (${dup.nombre} ${dup.apellido}).`;
  }
  if (limpio.telefono && !TELEFONO_RE.test(limpio.telefono)) errores.telefono = 'El teléfono no es válido (use solo números, +, espacios o guiones).';
  if (limpio.direccion.length > 200) errores.direccion = 'La dirección no puede superar los 200 caracteres.';
  if (coleccion === 'empleados') {
    if (!campos.id_rol) errores.id_rol = 'Debes seleccionar un rol.';
    else if (!buscarPor(datos.roles, 'id_rol', campos.id_rol)) errores.id_rol = 'El rol seleccionado no existe.';
    else limpio.id_rol = Number(campos.id_rol);
  }
  return resultado(errores, { datos: limpio });
}

// ---------- Solicitudes de cargos (RF-11, RF-12) ----------
const hoyLocal = () => new Date().toISOString().slice(0, 10);

// Convierte el texto del formulario (un requisito por línea) en una lista limpia
export function parsearRequisitos(texto) {
  const lineas = Array.isArray(texto) ? texto : String(texto ?? '').split('\n');
  return lineas
    .map((l) => String(l).replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function validarSolicitud(datos, campos, hoyStr = hoyLocal()) {
  const errores = {};
  const limpio = {
    titulo: String(campos.titulo ?? '').trim(),
    descripcion: String(campos.descripcion ?? '').trim(),
    ubicacion: String(campos.ubicacion ?? '').trim(),
    observacion: String(campos.observacion ?? '').trim(),
    fecha_cierre: campos.fecha_cierre ? String(campos.fecha_cierre) : null,
  };
  if (!limpio.titulo) errores.titulo = 'El título de la solicitud es obligatorio.';
  else if (limpio.titulo.length > 150) errores.titulo = 'El título no puede superar los 150 caracteres.';
  if (limpio.descripcion.length > 4000) errores.descripcion = 'La descripción no puede superar los 4000 caracteres.';
  if (limpio.ubicacion.length > 100) errores.ubicacion = 'La ubicación no puede superar los 100 caracteres.';
  if (limpio.observacion.length > 4000) errores.observacion = 'La observación no puede superar los 4000 caracteres.';
  if (limpio.fecha_cierre && limpio.fecha_cierre < hoyStr) errores.fecha_cierre = 'La fecha de cierre no puede ser anterior a hoy.';
  if (!campos.id_evaluador) errores.id_evaluador = 'Debes asignar un evaluador.';
  else if (!buscarPor(datos.empleados, 'id_empleado', campos.id_evaluador)) errores.id_evaluador = 'El evaluador no existe.';
  else limpio.id_evaluador = Number(campos.id_evaluador);
  return resultado(errores, { datos: limpio });
}

// campos: { id_cargo, descripcion, requisitos (texto o lista) }
export function validarDetalle(datos, idSolicitud, campos) {
  const errores = {};
  const idCargo = campos?.id_cargo;
  if (!idCargo) errores.id_cargo = 'Debes seleccionar un cargo.';
  if (!buscarPor(datos.solicitudes, 'id_solicitud', idSolicitud)) errores.id_cargo = 'La solicitud no existe.';
  else if (idCargo && datos.detalles.some((d) => d.id_solicitud === Number(idSolicitud) && d.id_cargo === Number(idCargo))) {
    errores.id_cargo = 'Ese cargo ya fue agregado a la solicitud.';
  }
  const descripcion = String(campos?.descripcion ?? '').trim();
  if (descripcion.length > 2000) errores.descripcion = 'La descripción del cargo no puede superar los 2000 caracteres.';
  const requisitos = parsearRequisitos(campos?.requisitos);
  if (requisitos.length === 0) errores.requisitos = 'Debes indicar al menos un requisito (uno por línea).';
  else if (requisitos.some((r) => r.length > 300)) errores.requisitos = 'Cada requisito no puede superar los 300 caracteres.';
  return resultado(errores, { datos: { id_cargo: Number(idCargo), descripcion, requisitos } });
}

export function validarQuitarDetalle(datos, idDetalle) {
  return datos.postulaciones.some((p) => p.id_detalle === Number(idDetalle))
    ? falla('id_cargo', 'No se puede quitar: ya existen postulaciones para este cargo.')
    : resultado({});
}

// Una solicitud solo se publica si tiene al menos un cargo y todos con requisitos
export function validarPublicar(datos, idSolicitud) {
  const sol = buscarPor(datos.solicitudes, 'id_solicitud', idSolicitud);
  if (!sol) return falla('publicar', 'La solicitud no existe.');
  const detalles = datos.detalles.filter((d) => d.id_solicitud === sol.id_solicitud);
  if (detalles.length === 0) return falla('publicar', 'Agrega al menos un cargo antes de publicar la solicitud.');
  if (detalles.some((d) => !d.requisitos || d.requisitos.length === 0)) {
    return falla('publicar', 'Todos los cargos deben tener requisitos antes de publicar.');
  }
  return resultado({});
}

// ---------- Postulaciones (RF-14, RF-15) ----------
export function validarPostulacion(datos, idCandidato, idDetalle) {
  const errores = {};
  if (!idCandidato) errores.id_candidato = 'Debes seleccionar un candidato.';
  if (!idDetalle) errores.id_detalle = 'Debes seleccionar un cargo ofertado.';
  if (Object.keys(errores).length) return resultado(errores);
  const repetida = datos.postulaciones.some((p) => p.id_candidato === Number(idCandidato) && p.id_detalle === Number(idDetalle));
  if (repetida) return falla('id_detalle', 'El candidato ya está postulado a este cargo.');
  return resultado({});
}

export function validarCambioEstado(datos, idPostulacion, idEstado) {
  if (!buscarPor(datos.postulaciones, 'id_postulacion', idPostulacion)) return falla('id_estado', 'La postulación no existe.');
  if (!idEstado) return falla('id_estado', 'Debes seleccionar un estado.');
  if (estadoActual(datos, idPostulacion)?.id_estado === Number(idEstado)) return falla('id_estado', 'La postulación ya se encuentra en ese estado.');
  return resultado({});
}

// ---------- Entrevistas y evaluaciones (RF-18, RF-20) ----------
export function validarEntrevista(datos, campos, hoyStr) {
  const errores = {};
  if (!campos.id_postulacion) errores.id_postulacion = 'Debes seleccionar una postulación.';
  if (!campos.id_empleado) errores.id_empleado = 'Debes seleccionar un entrevistador.';
  if (!campos.fecha_entrevista) errores.fecha_entrevista = 'La fecha es obligatoria.';
  else if (campos.fecha_entrevista < hoyStr) errores.fecha_entrevista = 'La fecha no puede ser anterior a hoy.';
  else if (
    campos.id_empleado &&
    datos.entrevistas.some((e) => e.id_empleado === Number(campos.id_empleado) && e.fecha_entrevista === campos.fecha_entrevista)
  ) errores.fecha_entrevista = 'El entrevistador ya tiene una entrevista ese día.';
  return resultado(errores);
}

export function validarEvaluacion(datos, campos) {
  const errores = {};
  if (!campos.id_entrevista) errores.id_entrevista = 'Debes seleccionar una entrevista.';
  else if (datos.evaluaciones.some((e) => e.id_entrevista === Number(campos.id_entrevista)))
    errores.id_entrevista = 'Esta entrevista ya tiene una evaluación registrada.';
  const texto = String(campos.calificacion ?? '').trim().replace(',', '.');
  const nota = Number(texto);
  if (texto === '' || Number.isNaN(nota)) errores.calificacion = 'La calificación es obligatoria y debe ser un número.';
  else if (nota < 0 || nota > 100) errores.calificacion = 'La calificación debe estar entre 0 y 100.';
  const comentarios = String(campos.comentarios ?? '').trim();
  if (comentarios.length > 4000) errores.comentarios = 'Los comentarios no pueden superar los 4000 caracteres.';
  return resultado(errores, { calificacion: Math.round(nota * 100) / 100, comentarios });
}

// ---------- Documentos adjuntos ----------
// archivos: [{ categoria, nombre_archivo, tamano, ... }] ya leídos por services/documentos.js
export function validarDocumentos(archivos, { exigirCV = false } = {}) {
  const lista = archivos ?? [];
  if (exigirCV && !lista.some((a) => a.categoria === CATEGORIA_CV)) {
    return falla('archivos', 'Debes adjuntar tu currículum (PDF o Word).');
  }
  const mal = lista.find((a) => !EXTENSIONES.includes(extensionDe(a.nombre_archivo)) || a.tamano > MAX_BYTES || a.tamano === 0);
  if (mal) return falla('archivos', `El archivo "${mal.nombre_archivo}" no es válido (solo PDF o Word de hasta 1 MB).`);
  return resultado({});
}

// ---------- Postulación pública desde el sitio de ofertas ----------
// entrada: { persona, id_detalle, archivos, acepta }
export function validarPostulacionPublica(datos, entrada, hoyStr = hoyLocal()) {
  const errores = {};
  const detalle = buscarPor(datos.detalles, 'id_detalle', entrada.id_detalle);
  const solicitud = detalle && buscarPor(datos.solicitudes, 'id_solicitud', detalle.id_solicitud);
  if (!detalle || !solicitud || !solicitud.publicada) errores.oferta = 'La oferta no está disponible.';
  else if (solicitud.fecha_cierre && solicitud.fecha_cierre < hoyStr) errores.oferta = 'Esta oferta ya cerró su plazo de postulación.';

  const per = validarPersona(datos, 'candidatos', 'id_candidato', entrada.persona ?? {}, null, { ignorarDuplicado: true });
  if (!per.ok) Object.assign(errores, per.errores);

  const docs = validarDocumentos(entrada.archivos, { exigirCV: true });
  if (!docs.ok) errores.archivos = docs.error;
  if (!entrada.acepta) errores.acepta = 'Debes aceptar el uso de tus datos para el proceso de selección.';

  if (!errores.oferta && !errores.email && per.ok) {
    const existente = datos.candidatos.find((c) => normalizar(c.email) === normalizar(per.datos.email));
    if (existente && datos.postulaciones.some((p) => p.id_candidato === existente.id_candidato && p.id_detalle === detalle.id_detalle)) {
      errores.email = 'Ya existe una postulación con este correo para este cargo.';
    }
  }
  return resultado(errores, { datos: per.datos });
}
