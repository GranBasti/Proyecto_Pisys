// Datos ficticios que respetan el modelo de datos SQL de PISYS (más las tablas nuevas de documentos y requisitos).
// Contexto: empresa dedicada a la comercialización de salmón.
// Las fechas se calculan respecto a hoy para que la agenda y las ofertas siempre tengan sentido.

export const hoy = () => new Date().toISOString().slice(0, 10);

export const sumarDias = (dias, desde = new Date()) => {
  const d = new Date(desde);
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
};

const ts = (dias) => `${sumarDias(dias)}T10:00:00`;

// PDF mínimo (607 bytes) usado solo como documento de demostración
const PDF_DEMO = 'data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCAzMDAgMTQ0XSAvQ29udGVudHMgNCAwIFIgL1Jlc291cmNlcyA8PCAvRm9udCA8PCAvRjEgNSAwIFIgPj4gPj4gPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCA2MSA+PgpzdHJlYW0KQlQgL0YxIDE0IFRmIDIwIDgwIFRkIChEb2N1bWVudG8gZGUgZGVtb3N0cmFjaW9uIFBJU1lTKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCjUgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+CmVuZG9iagp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAwMDAwMDA1OCAwMDAwMCBuIAowMDAwMDAwMTE1IDAwMDAwIG4gCjAwMDAwMDAyNDEgMDAwMDAgbiAKMDAwMDAwMDM1MiAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDYgL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjQyMgolJUVPRgo=';
const TAM_PDF_DEMO = 605;

export function crearDatosIniciales() {
  return {
    roles: [
      { id_rol: 1, nombre_rol: 'Administrador' },
      { id_rol: 2, nombre_rol: 'Líder evaluador' },
      { id_rol: 3, nombre_rol: 'Analista' },
    ],
    estados: [
      { id_estado: 1, nombre_estado: 'Postulado' },
      { id_estado: 2, nombre_estado: 'En Revisión' },
      { id_estado: 3, nombre_estado: 'Rechazado' },
      { id_estado: 4, nombre_estado: 'Aprobado' },
    ],
    cargos: [
      { id_cargo: 1, nombre_cargo: 'Ejecutivo/a de Ventas Internacionales' },
      { id_cargo: 2, nombre_cargo: 'Supervisor/a de Calidad' },
      { id_cargo: 3, nombre_cargo: 'Analista de Logística y Exportaciones' },
      { id_cargo: 4, nombre_cargo: 'Jefe/a de Planta de Proceso' },
    ],
    candidatos: [
      { id_candidato: 1, nombre: 'Valentina', apellido: 'Rojas', telefono: '+56911111111', email: 'valentina.rojas@correo.test', direccion: 'Puerto Montt', origen: 'Ingreso interno' },
      { id_candidato: 2, nombre: 'Matías', apellido: 'Soto', telefono: '+56922222222', email: 'matias.soto@correo.test', direccion: 'Osorno', origen: 'Ingreso interno' },
      { id_candidato: 3, nombre: 'Camila', apellido: 'Núñez', telefono: '+56933333333', email: 'camila.nunez@correo.test', direccion: 'Puerto Varas', origen: 'Ingreso interno' },
      { id_candidato: 4, nombre: 'Felipe', apellido: 'Araya', telefono: '', email: 'felipe.araya@correo.test', direccion: '', origen: 'Postulación web' },
    ],
    empleados: [
      { id_empleado: 1, nombre: 'Andrea', apellido: 'Vidal', telefono: '+56944444444', email: 'admin@pisys.test', direccion: 'Puerto Montt', id_rol: 1 },
      { id_empleado: 2, nombre: 'Javier', apellido: 'Mora', telefono: '+56955555555', email: 'lider@pisys.test', direccion: 'Puerto Montt', id_rol: 2 },
      { id_empleado: 3, nombre: 'Paula', apellido: 'Reyes', telefono: '+56966666666', email: 'analista@pisys.test', direccion: 'Puerto Montt', id_rol: 3 },
    ],
    // Solicitud de CARGOS (puede publicarse en el sitio público para recibir postulaciones)
    solicitudes: [
      {
        id_solicitud: 1,
        titulo: 'Equipo Comercial y Exportaciones',
        descripcion: 'Buscamos reforzar el equipo que comercializa salmón fresco y congelado en mercados de Asia, Norteamérica y Europa.',
        ubicacion: 'Puerto Montt',
        fecha_cierre: sumarDias(30),
        observacion: 'Prioridad alta para el próximo trimestre.',
        id_evaluador: 2,
        publicada: true,
        fecha_publicacion: ts(-7),
      },
      {
        id_solicitud: 2,
        titulo: 'Aseguramiento de Calidad',
        descripcion: 'Velamos por la inocuidad y la trazabilidad del salmón que llega a nuestros clientes.',
        ubicacion: 'Calbuco',
        fecha_cierre: null,
        observacion: '',
        id_evaluador: 2,
        publicada: true,
        fecha_publicacion: ts(-3),
      },
      {
        id_solicitud: 3,
        titulo: 'Jefatura de Planta (borrador)',
        descripcion: '',
        ubicacion: 'Puerto Montt',
        fecha_cierre: null,
        observacion: 'Pendiente de definir requisitos con gerencia.',
        id_evaluador: 2,
        publicada: false,
        fecha_publicacion: null,
      },
    ],
    // Cada cargo ofertado lleva su descripción y sus requisitos
    detalles: [
      {
        id_detalle: 1, id_solicitud: 1, id_cargo: 1,
        descripcion: 'Gestiona la cartera de clientes internacionales y cierra contratos de venta de salmón.',
        requisitos: [
          'Título profesional en Administración, Comercio Internacional o carrera afín',
          '2 años de experiencia en ventas o exportaciones',
          'Inglés intermedio-avanzado',
          'Disponibilidad para viajar',
        ],
      },
      {
        id_detalle: 2, id_solicitud: 1, id_cargo: 3,
        descripcion: 'Coordina embarques, documentación de exportación y cadena de frío.',
        requisitos: [
          'Experiencia en logística o comercio exterior',
          'Manejo de Excel nivel intermedio',
          'Conocimiento de documentación aduanera (deseable)',
        ],
      },
      {
        id_detalle: 3, id_solicitud: 2, id_cargo: 2,
        descripcion: 'Verifica los estándares de calidad y la trazabilidad del producto.',
        requisitos: [
          'Técnico o profesional en Alimentos, Acuicultura o carrera afín',
          'Conocimiento de HACCP y Buenas Prácticas de Manufactura',
          'Disponibilidad para trabajar en turnos',
        ],
      },
    ],
    postulaciones: [
      { id_postulacion: 1, id_candidato: 1, id_detalle: 1, fecha_postulacion: ts(-10) },
      { id_postulacion: 2, id_candidato: 2, id_detalle: 1, fecha_postulacion: ts(-9) },
      { id_postulacion: 3, id_candidato: 3, id_detalle: 3, fecha_postulacion: ts(-5) },
    ],
    historial: [
      { id_historial: 1, id_postulacion: 1, id_estado: 1, fecha_cambio: ts(-10) },
      { id_historial: 2, id_postulacion: 1, id_estado: 2, fecha_cambio: ts(-8) },
      { id_historial: 3, id_postulacion: 2, id_estado: 1, fecha_cambio: ts(-9) },
      { id_historial: 4, id_postulacion: 3, id_estado: 1, fecha_cambio: ts(-5) },
    ],
    entrevistas: [
      { id_entrevista: 1, id_empleado: 3, id_postulacion: 1, fecha_entrevista: sumarDias(-3) },
      { id_entrevista: 2, id_empleado: 3, id_postulacion: 2, fecha_entrevista: sumarDias(2) },
    ],
    evaluaciones: [
      { id_evaluacion: 1, id_entrevista: 1, id_empleado: 3, calificacion: 86.5, comentarios: 'Buen dominio comercial y comunicación clara.' },
    ],
    // Documentos adjuntos: pertenecen a un candidato (CV, certificados) o a una evaluación (pruebas, tests)
    documentos: [
      {
        id_documento: 1, id_candidato: 1, id_evaluacion: null, categoria: 'Currículum',
        nombre_archivo: 'CV_Valentina_Rojas.pdf', tipo_mime: 'application/pdf', tamano: TAM_PDF_DEMO,
        contenido: PDF_DEMO, fecha_carga: ts(-10),
      },
      {
        id_documento: 2, id_candidato: null, id_evaluacion: 1, categoria: 'Test psicológico',
        nombre_archivo: 'Test_psicologico_Valentina.pdf', tipo_mime: 'application/pdf', tamano: TAM_PDF_DEMO,
        contenido: PDF_DEMO, fecha_carga: ts(-3),
      },
    ],
  };
}

// Contraseña de demostración (el modelo SQL aún no guarda credenciales: ver informe, RF-06)
export const CLAVE_DEMO = 'pisys123';
