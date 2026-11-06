// Reducer: único lugar donde se modifica el estado de los datos.
export const siguienteId = (lista, idKey) => lista.reduce((max, x) => Math.max(max, x[idKey]), 0) + 1;

// Agrega documentos a la colección con ids correlativos. "dueno" es { id_candidato } o { id_evaluacion }.
function agregarDocs(documentos = [], archivos = [], dueno, fecha) {
  let id = documentos.reduce((max, d) => Math.max(max, d.id_documento), 0);
  const nuevos = archivos.map((a) => ({
    id_candidato: null,
    id_evaluacion: null,
    ...a,
    ...dueno,
    id_documento: ++id,
    fecha_carga: fecha,
  }));
  return [...documentos, ...nuevos];
}

export function dataReducer(state, action) {
  switch (action.type) {
    case 'agregar': {
      const lista = state[action.coleccion];
      return { ...state, [action.coleccion]: [...lista, { ...action.datos, [action.idKey]: siguienteId(lista, action.idKey) }] };
    }
    case 'actualizar':
      return {
        ...state,
        [action.coleccion]: state[action.coleccion].map((x) => (x[action.idKey] === action.id ? { ...x, ...action.datos } : x)),
      };
    case 'eliminar':
      return { ...state, [action.coleccion]: state[action.coleccion].filter((x) => x[action.idKey] !== action.id) };
    case 'postular': {
      // Crea la postulación y su primer registro en el historial (estado "Postulado")
      const id_postulacion = siguienteId(state.postulaciones, 'id_postulacion');
      const inicial = state.estados.find((e) => e.nombre_estado === 'Postulado') ?? state.estados[0];
      return {
        ...state,
        postulaciones: [
          ...state.postulaciones,
          { id_postulacion, id_candidato: action.id_candidato, id_detalle: action.id_detalle, fecha_postulacion: action.fecha },
        ],
        historial: [
          ...state.historial,
          { id_historial: siguienteId(state.historial, 'id_historial'), id_postulacion, id_estado: inicial.id_estado, fecha_cambio: action.fecha },
        ],
      };
    }
    case 'cambiarEstado':
      // El historial nunca se edita ni se borra: solo se agregan registros (RF-15)
      return {
        ...state,
        historial: [
          ...state.historial,
          {
            id_historial: siguienteId(state.historial, 'id_historial'),
            id_postulacion: action.id_postulacion,
            id_estado: action.id_estado,
            fecha_cambio: action.fecha,
          },
        ],
      };
    case 'crearCandidato': {
      // Crea el candidato y, si trae archivos, sus documentos (RF-04 + adjuntos)
      const id_candidato = siguienteId(state.candidatos, 'id_candidato');
      const base = { ...state, candidatos: [...state.candidatos, { ...action.datos, id_candidato }] };
      return { ...base, documentos: agregarDocs(base.documentos, action.archivos, { id_candidato }, action.fecha) };
    }
    case 'agregarDocumentos':
      return { ...state, documentos: agregarDocs(state.documentos, action.archivos, action.dueno, action.fecha) };
    case 'eliminarDocumento':
      return { ...state, documentos: (state.documentos ?? []).filter((d) => d.id_documento !== action.id) };
    case 'registrarEvaluacion': {
      const id_evaluacion = siguienteId(state.evaluaciones, 'id_evaluacion');
      return {
        ...state,
        evaluaciones: [...state.evaluaciones, { ...action.datos, id_evaluacion }],
        documentos: agregarDocs(state.documentos, action.archivos, { id_evaluacion }, action.fecha),
      };
    }
    case 'postularPublico': {
      // Un solo paso: candidato (nuevo o existente por email) + documentos + postulación + historial
      const email = String(action.persona.email).trim().toLowerCase();
      const existente = state.candidatos.find((c) => c.email.trim().toLowerCase() === email);
      let base = state;
      let id_candidato;
      if (existente) {
        id_candidato = existente.id_candidato;
      } else {
        id_candidato = siguienteId(state.candidatos, 'id_candidato');
        base = { ...base, candidatos: [...base.candidatos, { ...action.persona, id_candidato, origen: 'Postulación web' }] };
      }
      base = { ...base, documentos: agregarDocs(base.documentos, action.archivos, { id_candidato }, action.fecha) };
      return dataReducer(base, { type: 'postular', id_candidato, id_detalle: action.id_detalle, fecha: action.fecha });
    }
    case 'reemplazar':
      return action.estado;
    default:
      return state;
  }
}
