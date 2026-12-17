// Mejoras EVA3: métricas alineadas, tarjeta de postulación en secciones, carpeta del postulante, estado de la IA y calendario legible.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Calendario from '../../components/Calendario.jsx';
import InformesIA from '../../components/InformesIA.jsx';
import { ToastProvider } from '../../context/ToastContext.jsx';
import { error, llamadas, montar, reiniciar, respuesta, simularApi, USUARIOS } from '../../test/utils.jsx';

const DASHBOARD = {
  contadores: { postulaciones: 12, entrevistasProximas: 2, ofertasPublicadas: 3, ofertasBorrador: 1, candidatos: 5, solicitudes: { 'En proceso': 2 }, evaluacionesPendientes: 0, pruebasPendientes: 1 },
  postulacionesPorEstado: { Postulado: 3 }, postulacionesPorSemana: [], alertas: [], proximasEntrevistas: [],
};
const base = (usuario) => ({ 'GET /api/auth/perfil': usuario, 'GET /api/notificaciones': { datos: [] }, 'GET /api/dashboard': DASHBOARD });

const POSTULACION = {
  id: 7, fechaPostulacion: '2026-11-20T10:00:00.000Z', estado: 'En Revisión',
  candidato: { id: 4, nombre: 'Valentina', apellido: 'Rojas', iniciales: 'VR', email: 'vale@correo.test', telefono: '+56 9 1111 2222', habilidades: ['HACCP', 'Excel'] },
  oferta: { id: 1, cargo: 'Supervisor/a de Calidad', categoria: 'Calidad', ubicacion: 'Puerto Montt', modalidad: 'presencial' },
  entrevistas: 2, proximaEntrevista: { fecha: '2026-12-20', hora: '10:30' }, promedioEvaluaciones: 4.5,
  tieneCv: true, documentos: 3, pruebas: { pendientes: 1, completadas: 2 }, informesIA: 1,
};

beforeEach(() => reiniciar());
afterEach(() => reiniciar());

describe('panel: métricas alineadas', () => {
  it('cada tarjeta muestra icono, cifra y texto en columna, y el detalle de ofertas va en su propia línea', async () => {
    simularApi(base(USUARIOS.analista));
    montar('/panel', { usuario: true });
    await screen.findByRole('heading', { name: 'Hola, Andrea' });
    const tarjeta = (await screen.findByText('Ofertas publicadas')).closest('.contador-tarjeta');
    expect(within(tarjeta).getByText('3')).toHaveClass('contador-cifra');
    expect(within(tarjeta).getByText('1 en borrador')).toHaveClass('contador-extra');
    // todas las tarjetas tienen la misma estructura (cifra, texto y línea extra), así las cifras quedan a la misma altura
    const tarjetas = document.querySelectorAll('.contador-tarjeta');
    expect(tarjetas.length).toBeGreaterThanOrEqual(5);
    tarjetas.forEach((t) => {
      expect(t.querySelectorAll('.contador-cifra')).toHaveLength(1);
      expect(t.querySelectorAll('.contador-texto')).toHaveLength(1);
      expect(t.querySelectorAll('.contador-extra')).toHaveLength(1);
    });
  });
});

describe('postulaciones: una tarjeta por persona, en secciones', () => {
  const lista = { datos: [POSTULACION], pagina: 1, paginas: 1, total: 1 };

  it('reúne contacto, proceso, pruebas e informes y documentos en una sola tarjeta', async () => {
    simularApi({ ...base(USUARIOS.analista), 'GET /api/postulaciones': lista });
    montar('/postulaciones', { usuario: true });
    const ficha = await screen.findByRole('article', { name: 'Postulación de Valentina Rojas' });
    expect(within(ficha).getByText('vale@correo.test')).toBeInTheDocument();
    expect(within(ficha).getByText('+56 9 1111 2222')).toBeInTheDocument();
    expect(within(ficha).getByText('HACCP')).toBeInTheDocument();
    expect(within(ficha).getByText('Supervisor/a de Calidad · Puerto Montt')).toBeInTheDocument();
    expect(within(ficha).getByText('En Revisión')).toBeInTheDocument();
    for (const seccion of ['Contacto', 'Proceso', 'Pruebas e informes', 'Documentos']) expect(within(ficha).getByRole('region', { name: seccion })).toBeInTheDocument();
    expect(within(ficha).getByText('Evaluación promedio').previousSibling).toHaveTextContent('4.5');
    expect(within(ficha).getByText(/Próxima: .*10:30/)).toBeInTheDocument();
    expect(within(ficha).getByText(/Pruebas respondidas · 1 pendiente/)).toBeInTheDocument();
    expect(within(ficha).getByText(/Con CV · 3 documentos en su carpeta/)).toBeInTheDocument();
    expect(within(ficha).getByRole('link', { name: 'Abrir' })).toHaveAttribute('href', '/postulaciones/7');
    expect(within(ficha).getByRole('link', { name: /Carpeta/ })).toHaveAttribute('href', '/candidatos/4');
  });
  it('sin CV, sin teléfono ni próxima entrevista muestra valores neutros; el evaluador no ve el enlace a la carpeta', async () => {
    const vacia = { ...POSTULACION, candidato: { ...POSTULACION.candidato, telefono: null, habilidades: [] }, proximaEntrevista: null, promedioEvaluaciones: null, tieneCv: false, documentos: 0, entrevistas: 1, informesIA: 0, pruebas: { pendientes: 0, completadas: 1 } };
    simularApi({ ...base(USUARIOS.evaluador), 'GET /api/postulaciones': { datos: [vacia], pagina: 1, paginas: 1, total: 1 } });
    montar('/postulaciones', { usuario: true });
    const ficha = await screen.findByRole('article', { name: /Valentina Rojas/ });
    expect(within(ficha).getByText('Sin teléfono')).toBeInTheDocument();
    expect(within(ficha).getByText('Evaluación promedio').previousSibling).toHaveTextContent('—');
    expect(within(ficha).getByText(/Sin CV · 0 documentos/)).toBeInTheDocument();
    expect(within(ficha).queryByText(/Próxima:/)).not.toBeInTheDocument();
    expect(within(ficha).queryByRole('link', { name: /Carpeta/ })).not.toBeInTheDocument();
  });
  it('filtra por estado y muestra el vacío cuando no hay resultados', async () => {
    const f = simularApi({ ...base(USUARIOS.analista), 'GET /api/postulaciones': (url) => (url.includes('estado=Aprobado') ? { datos: [], pagina: 1, paginas: 1, total: 0 } : lista) });
    montar('/postulaciones', { usuario: true });
    await screen.findByRole('article');
    fireEvent.click(screen.getByRole('tab', { name: 'Aprobado' }));
    await screen.findByText('No hay postulaciones en esta vista');
    expect(llamadas(f, 'GET', '/api/postulaciones').length).toBeGreaterThanOrEqual(2);
  });
});

describe('carpeta del postulante', () => {
  const CANDIDATO = { id: 4, nombre: 'Valentina', apellido: 'Rojas', email: 'vale@correo.test', origen: 'Postulación web', fechaRegistro: '2026-11-20T10:00:00.000Z', habilidades: [], postulaciones: [7], documentos: [], carpeta: { nombre: 'valentina-rojas-abc123' } };
  const CARPETA = {
    candidato: CANDIDATO, perfil: { resumen: '', habilidades: [] }, carpeta: { nombre: 'valentina-rojas-abc123', fechaCreacion: '2026-11-20T10:00:00.000Z' },
    documentos: [
      { id: 1, categoria: 'Currículum', nombreArchivo: 'cv.pdf', tipoMime: 'application/pdf', tamano: 2048, fechaCarga: '2026-11-20T10:00:00.000Z', idPostulacion: 7 },
      { id: 2, categoria: 'Certificado', nombreArchivo: 'haccp.pdf', tipoMime: 'application/pdf', tamano: 4096, fechaCarga: '2026-11-21T10:00:00.000Z', idPostulacion: null },
    ],
    resumenDocumentos: { total: 2, bytes: 6144, porCategoria: { Currículum: 1, Certificado: 1 } },
    postulaciones: [{ id: 7, cargo: 'Supervisor/a de Calidad', estado: 'En Revisión', fechaPostulacion: '2026-11-20T10:00:00.000Z', entrevistas: 1, pruebas: { pendientes: 0, completadas: 1 }, informes: [{ id: 'i1', tipo: 'resumen', fecha: '2026-11-22T10:00:00.000Z', revision: 'pendiente' }] }],
    actividad: [{ accion: 'SUBE_DOCUMENTO', fecha: '2026-11-21T10:00:00.000Z', idPostulacion: 7 }],
  };
  const rutas = (extra = {}) => ({ ...base(USUARIOS.analista), 'GET /api/candidatos/4': CANDIDATO, 'GET /api/candidatos/4/carpeta': CARPETA, ...extra });

  it('muestra resumen, documentos, postulaciones, pruebas, informes y actividad', async () => {
    simularApi(rutas());
    montar('/candidatos/4', { usuario: true });
    const carpeta = await screen.findByRole('region', { name: 'Carpeta del postulante' });
    expect(await within(carpeta).findByText('haccp.pdf')).toBeInTheDocument();
    expect(within(carpeta).getByText('cv.pdf')).toBeInTheDocument();
    expect(within(carpeta).getByText('6 KB')).toBeInTheDocument();
    expect(within(carpeta).getByRole('link', { name: 'Supervisor/a de Calidad' })).toHaveAttribute('href', '/postulaciones/7');
    expect(within(carpeta).getByText(/1 prueba respondida · 1 informe de IA/)).toBeInTheDocument();
    expect(within(carpeta).getByText(/Se subió un documento · postulación #7/)).toBeInTheDocument();
    // el currículum no se puede quitar; los demás adjuntos sí
    expect(within(carpeta).queryByRole('button', { name: 'Quitar cv.pdf' })).not.toBeInTheDocument();
    expect(within(carpeta).getByRole('button', { name: 'Quitar haccp.pdf' })).toBeInTheDocument();
  });
  it('sube un documento con su tipo y postulación, y recarga la carpeta', async () => {
    const f = simularApi(rutas({ 'POST /api/candidatos/4/documentos': respuesta(201, { id: 9 }) }));
    montar('/candidatos/4', { usuario: true });
    const carpeta = await screen.findByRole('region', { name: 'Carpeta del postulante' });
    await within(carpeta).findByText('haccp.pdf');
    fireEvent.click(within(carpeta).getByRole('button', { name: /Subir a la carpeta/ }));
    expect(await within(carpeta).findByText('Elige el archivo que quieres subir.')).toBeInTheDocument();
    expect(llamadas(f, 'POST', '/api/candidatos/4/documentos')).toHaveLength(0);

    fireEvent.change(within(carpeta).getByLabelText('Tipo de documento'), { target: { value: 'Carta de recomendación' } });
    fireEvent.change(within(carpeta).getByLabelText('Postulación (opcional)'), { target: { value: '7' } });
    const archivo = new File(['%PDF-1.4'], 'carta.pdf', { type: 'application/pdf' });
    fireEvent.change(within(carpeta).getByLabelText(/Archivo/), { target: { files: [archivo] } });
    fireEvent.click(within(carpeta).getByRole('button', { name: /Subir a la carpeta/ }));
    await waitFor(() => expect(llamadas(f, 'POST', '/api/candidatos/4/documentos')).toHaveLength(1));
    const form = llamadas(f, 'POST', '/api/candidatos/4/documentos')[0][1].body;
    expect(form.get('categoria')).toBe('Carta de recomendación');
    expect(form.get('idPostulacion')).toBe('7');
    expect(form.get('archivo').name).toBe('carta.pdf');
    await waitFor(() => expect(llamadas(f, 'GET', '/api/candidatos/4/carpeta').length).toBeGreaterThanOrEqual(2));
  });
  it('muestra el error de la API junto al archivo cuando se rechaza', async () => {
    simularApi(rutas({ 'POST /api/candidatos/4/documentos': error(415, 'TIPO_NO_SOPORTADO', 'Solo se aceptan archivos PDF, DOC, DOCX, PNG o JPG.') }));
    montar('/candidatos/4', { usuario: true });
    const carpeta = await screen.findByRole('region', { name: 'Carpeta del postulante' });
    await within(carpeta).findByText('haccp.pdf');
    fireEvent.change(within(carpeta).getByLabelText(/Archivo/), { target: { files: [new File(['x'], 'raro.exe')] } });
    fireEvent.click(within(carpeta).getByRole('button', { name: /Subir a la carpeta/ }));
    expect(await within(carpeta).findByText('Solo se aceptan archivos PDF, DOC, DOCX, PNG o JPG.')).toBeInTheDocument();
  });
  it('quita un adjunto tras confirmar y cancela sin llamar a la API', async () => {
    const f = simularApi(rutas({ 'DELETE /api/documentos/2': respuesta(204) }));
    montar('/candidatos/4', { usuario: true });
    const carpeta = await screen.findByRole('region', { name: 'Carpeta del postulante' });
    await within(carpeta).findByText('haccp.pdf');
    fireEvent.click(within(carpeta).getByRole('button', { name: 'Quitar haccp.pdf' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(llamadas(f, 'DELETE', '/api/documentos/2')).toHaveLength(0);
    fireEvent.click(within(carpeta).getByRole('button', { name: 'Quitar haccp.pdf' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Quitar' }));
    await waitFor(() => expect(llamadas(f, 'DELETE', '/api/documentos/2')).toHaveLength(1));
  });
  it('descarga un documento con el token (no con un enlace directo)', async () => {
    const f = simularApi(rutas({ 'GET /api/documentos/2/descargar': respuesta(200, undefined, { blob: new Blob(['pdf']) }) }));
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:x');
    globalThis.URL.revokeObjectURL = vi.fn();
    montar('/candidatos/4', { usuario: true });
    const carpeta = await screen.findByRole('region', { name: 'Carpeta del postulante' });
    await within(carpeta).findByText('haccp.pdf');
    fireEvent.click(within(carpeta).getByRole('button', { name: 'Descargar haccp.pdf' }));
    await waitFor(() => expect(llamadas(f, 'GET', '/api/documentos/2/descargar')).toHaveLength(1));
  });
  it('si la carpeta no carga, muestra el error con reintento', async () => {
    simularApi(rutas({ 'GET /api/candidatos/4/carpeta': error(500, 'ERROR', 'No se pudo leer la carpeta.') }));
    montar('/candidatos/4', { usuario: true });
    expect(await screen.findByText('No se pudo leer la carpeta.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

describe('estado de la IA en Pruebas', () => {
  const rutas = (ia) => ({ ...base(USUARIOS.analista), 'GET /api/ia/estado': ia, 'GET /api/pruebas/plantillas': { datos: [] }, 'GET /api/ofertas': { datos: [] } });

  it('avisa cuando la IA es simulada y cómo conectar un modelo', async () => {
    simularApi(rutas({ proveedor: 'mock', modelo: 'simulado-local', real: false }));
    montar('/pruebas', { usuario: true });
    const aviso = await screen.findByText(/IA simulada:/);
    expect(aviso.closest('.ia-estado')).toHaveClass('simulada');
    expect(aviso.closest('.ia-estado')).toHaveTextContent('ANTHROPIC_API_KEY');
  });
  it('indica el modelo conectado cuando es real', async () => {
    simularApi(rutas({ proveedor: 'claude', modelo: 'claude-sonnet-5-5', real: true }));
    montar('/pruebas', { usuario: true });
    const aviso = await screen.findByText(/IA conectada:/);
    expect(aviso.closest('.ia-estado')).toHaveClass('real');
    expect(aviso.closest('.ia-estado')).toHaveTextContent('claude · claude-sonnet-5-5');
  });
  it('si el estado no se puede leer, no muestra nada', async () => {
    simularApi({ ...rutas({}), 'GET /api/ia/estado': error(500, 'ERROR', 'x') });
    montar('/pruebas', { usuario: true });
    await screen.findByRole('heading', { name: 'Pruebas e IA' });
    expect(document.querySelector('.ia-estado')).toBeNull();
  });
});

describe('calendario: día y entrevistas se distinguen', () => {
  const grupos = { '2026-12-03': [{ id: 1 }, { id: 2 }, { id: 3 }] };
  it('el número del día y el contador de entrevistas son elementos distintos y hay una leyenda', () => {
    render(<Calendario anio={2026} mes={11} grupos={grupos} seleccion="" onSeleccion={() => {}} onMes={() => {}} />);
    const dia = screen.getByLabelText('jueves 3 de diciembre, 3 entrevistas');
    expect(dia.querySelector('.numero')).toHaveTextContent('3');
    const marca = dia.querySelector('.marca');
    expect(marca).toHaveTextContent('3');
    expect(marca).toHaveAttribute('title', '3 entrevistas');
    expect(marca.querySelector('svg')).not.toBeNull(); // el icono distingue el contador del número del día
    expect(screen.getByText(/= día del mes/)).toBeInTheDocument();
    expect(screen.getByText(/= entrevistas agendadas ese día/)).toBeInTheDocument();
    expect(screen.getByLabelText('viernes 4 de diciembre, sin entrevistas').querySelector('.marca')).toBeNull();
  });
});

describe('informes de IA: se muestra el contenido', () => {
  const informe = (extra) => ({ id: 'i1', tipo: 'preguntas', proveedor: 'gemini', modelo: 'm', fecha: '2026-12-16T10:00:00.000Z', revision: { estado: 'pendiente' }, advertencia: 'Pendiente de revisión humana: no usar para decidir hasta que una persona lo revise.', ...extra });
  it('las preguntas se muestran con su objetivo y los criterios con su evidencia', async () => {
    const informes = [
      informe({ contenido: { preguntas: [{ pregunta: '¿Qué proyecto web destacas?', objetivo: 'Verificar experiencia' }] } }),
      informe({ id: 'i2', tipo: 'adecuacion', contenido: { puntaje: 70, criterios: [{ criterio: 'SQL', cumple: 'parcial', evidencia: 'Menciona SQL básico' }] } }),
    ];
    simularApi({ 'GET /api/ia/estado': { proveedor: 'gemini', modelo: 'm', real: true, limitaciones: [] } });
    render(<ToastProvider><InformesIA postulacion={{ id: 7, informesIA: informes }} analista onCambio={() => {}} /></ToastProvider>);
    expect(await screen.findByText('¿Qué proyecto web destacas?')).toBeInTheDocument();
    expect(screen.getByText('Objetivo: Verificar experiencia')).toBeInTheDocument();
    expect(screen.getByText('70 de 100')).toBeInTheDocument();
    expect(screen.getByText(/Cumple en parte/)).toBeInTheDocument();
    expect(screen.getByText('Menciona SQL básico')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('{"pregunta"');
  });
});
