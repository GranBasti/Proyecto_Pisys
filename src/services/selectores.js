// Funciones puras para "consultar" los datos (equivalen a los JOIN del modelo SQL).

export const nombreCompleto = (p) => (p ? `${p.nombre} ${p.apellido}` : '—');

export const buscarPor = (lista, idKey, id) => lista.find((x) => x[idKey] === Number(id));

const porFecha = (a, b) =>
  a.fecha_cambio === b.fecha_cambio ? a.id_historial - b.id_historial : a.fecha_cambio < b.fecha_cambio ? -1 : 1;

// Historial de una postulación, del más antiguo al más reciente, con el estado resuelto.
export function historialDe(datos, idPostulacion) {
  return datos.historial
    .filter((h) => h.id_postulacion === Number(idPostulacion))
    .sort(porFecha)
    .map((h) => ({ ...h, estado: buscarPor(datos.estados, 'id_estado', h.id_estado) }));
}

// Estado actual = último registro del historial (RF-15)
export function estadoActual(datos, idPostulacion) {
  const h = historialDe(datos, idPostulacion);
  return h.length ? h[h.length - 1].estado ?? null : null;
}

export function etiquetaOferta(datos, detalle) {
  if (!detalle) return '—';
  const cargo = buscarPor(datos.cargos, 'id_cargo', detalle.id_cargo);
  const sol = buscarPor(datos.solicitudes, 'id_solicitud', detalle.id_solicitud);
  return `${cargo ? cargo.nombre_cargo : 'Cargo'} · ${sol?.titulo || `Solicitud #${detalle.id_solicitud}`}`;
}

export function etiquetaPostulacion(datos, post) {
  const cand = buscarPor(datos.candidatos, 'id_candidato', post.id_candidato);
  const det = buscarPor(datos.detalles, 'id_detalle', post.id_detalle);
  return `${nombreCompleto(cand)} — ${etiquetaOferta(datos, det)}`;
}

// Cantidad de postulaciones por estado actual (reporte simple, RF-22)
export function conteoPorEstado(datos) {
  return datos.estados.map((estado) => ({
    estado,
    total: datos.postulaciones.filter((p) => estadoActual(datos, p.id_postulacion)?.id_estado === estado.id_estado).length,
  }));
}

export function entrevistasConDetalle(datos) {
  return datos.entrevistas
    .map((e) => {
      const post = buscarPor(datos.postulaciones, 'id_postulacion', e.id_postulacion);
      return {
        ...e,
        candidato: nombreCompleto(buscarPor(datos.candidatos, 'id_candidato', post?.id_candidato)),
        oferta: etiquetaOferta(datos, buscarPor(datos.detalles, 'id_detalle', post?.id_detalle)),
        entrevistador: nombreCompleto(buscarPor(datos.empleados, 'id_empleado', e.id_empleado)),
        evaluada: datos.evaluaciones.some((ev) => ev.id_entrevista === e.id_entrevista),
      };
    })
    .sort((a, b) => (a.fecha_entrevista < b.fecha_entrevista ? -1 : a.fecha_entrevista > b.fecha_entrevista ? 1 : 0));
}

export function proximasEntrevistas(datos, hoyStr) {
  return entrevistasConDetalle(datos).filter((e) => e.fecha_entrevista >= hoyStr);
}

// Ranking de una oferta: promedio de calificaciones por postulación, de mayor a menor (RF-21)
export function ranking(datos, idDetalle) {
  const filas = [];
  datos.postulaciones
    .filter((p) => p.id_detalle === Number(idDetalle))
    .forEach((p) => {
      const ids = datos.entrevistas.filter((e) => e.id_postulacion === p.id_postulacion).map((e) => e.id_entrevista);
      const evs = datos.evaluaciones.filter((ev) => ids.includes(ev.id_entrevista) && ev.calificacion != null);
      if (!evs.length) return;
      const promedio = evs.reduce((s, ev) => s + Number(ev.calificacion), 0) / evs.length;
      filas.push({
        id_postulacion: p.id_postulacion,
        candidato: nombreCompleto(buscarPor(datos.candidatos, 'id_candidato', p.id_candidato)),
        calificacion: Math.round(promedio * 100) / 100,
        comentarios: evs[evs.length - 1].comentarios || '—',
      });
    });
  return filas
    .sort((a, b) => b.calificacion - a.calificacion)
    .map((f, i) => ({ ...f, posicion: i + 1 }));
}

const pad = (n) => String(n).padStart(2, '0');

export function formatearFecha(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  const hora = iso.length > 10 ? ` ${iso.slice(11, 16)}` : '';
  return `${pad(d)}-${pad(m)}-${y}${hora}`;
}

// ---------- Ofertas publicadas (sitio público) ----------
export const ofertaVigente = (sol, hoyStr) => Boolean(sol && sol.publicada && (!sol.fecha_cierre || sol.fecha_cierre >= hoyStr));

// Lista de cargos ofertados que un candidato puede ver y postular
export function ofertasPublicas(datos, hoyStr) {
  return datos.detalles
    .map((d) => ({
      detalle: d,
      solicitud: buscarPor(datos.solicitudes, 'id_solicitud', d.id_solicitud),
      cargo: buscarPor(datos.cargos, 'id_cargo', d.id_cargo),
    }))
    .filter((o) => ofertaVigente(o.solicitud, hoyStr))
    .sort((a, b) => (a.solicitud.fecha_publicacion < b.solicitud.fecha_publicacion ? 1 : -1));
}

// ---------- Documentos ----------
const porFechaCarga = (a, b) => (a.fecha_carga < b.fecha_carga ? -1 : a.fecha_carga > b.fecha_carga ? 1 : a.id_documento - b.id_documento);

export const documentosDeCandidato = (datos, idCandidato) =>
  (datos.documentos ?? []).filter((d) => d.id_candidato === Number(idCandidato)).sort(porFechaCarga);

export const documentosDeEvaluacion = (datos, idEvaluacion) =>
  (datos.documentos ?? []).filter((d) => d.id_evaluacion === Number(idEvaluacion)).sort(porFechaCarga);

// Evaluaciones de una postulación (a través de sus entrevistas), con su entrevista y documentos
export function evaluacionesDePostulacion(datos, idPostulacion) {
  return datos.entrevistas
    .filter((e) => e.id_postulacion === Number(idPostulacion))
    .flatMap((e) =>
      datos.evaluaciones
        .filter((ev) => ev.id_entrevista === e.id_entrevista)
        .map((ev) => ({
          ...ev,
          fecha_entrevista: e.fecha_entrevista,
          evaluador: nombreCompleto(buscarPor(datos.empleados, 'id_empleado', ev.id_empleado)),
          documentos: documentosDeEvaluacion(datos, ev.id_evaluacion),
        }))
    );
}

export function evaluacionesConDetalle(datos) {
  return datos.evaluaciones.map((ev) => {
    const ent = buscarPor(datos.entrevistas, 'id_entrevista', ev.id_entrevista);
    const post = buscarPor(datos.postulaciones, 'id_postulacion', ent?.id_postulacion);
    return {
      ...ev,
      fecha_entrevista: ent?.fecha_entrevista,
      id_postulacion: post?.id_postulacion,
      candidato: nombreCompleto(buscarPor(datos.candidatos, 'id_candidato', post?.id_candidato)),
      evaluador: nombreCompleto(buscarPor(datos.empleados, 'id_empleado', ev.id_empleado)),
      documentos: documentosDeEvaluacion(datos, ev.id_evaluacion),
    };
  });
}
