import { describe, it, expect } from 'vitest';
import { crearDatosIniciales } from '../data/seed.js';
import { dataReducer, siguienteId } from './reducer.js';

describe('dataReducer', () => {
  it('siguienteId calcula el máximo + 1 (y 1 si la lista está vacía)', () => {
    expect(siguienteId([{ id: 3 }, { id: 7 }], 'id')).toBe(8);
    expect(siguienteId([], 'id')).toBe(1);
  });

  it('agregar asigna un id nuevo y no modifica el estado anterior', () => {
    const antes = crearDatosIniciales();
    const despues = dataReducer(antes, { type: 'agregar', coleccion: 'cargos', idKey: 'id_cargo', datos: { nombre_cargo: 'DevOps' } });
    expect(despues.cargos).toHaveLength(antes.cargos.length + 1);
    expect(despues.cargos.at(-1)).toEqual({ nombre_cargo: 'DevOps', id_cargo: 5 });
    expect(antes.cargos).toHaveLength(4);
  });

  it('actualizar cambia solo el registro indicado', () => {
    const r = dataReducer(crearDatosIniciales(), { type: 'actualizar', coleccion: 'roles', idKey: 'id_rol', id: 2, datos: { nombre_rol: 'Jefatura' } });
    expect(r.roles.find((x) => x.id_rol === 2).nombre_rol).toBe('Jefatura');
    expect(r.roles.find((x) => x.id_rol === 1).nombre_rol).toBe('Administrador');
  });

  it('eliminar quita el registro', () => {
    const r = dataReducer(crearDatosIniciales(), { type: 'eliminar', coleccion: 'cargos', idKey: 'id_cargo', id: 3 });
    expect(r.cargos.map((c) => c.id_cargo)).toEqual([1, 2, 4]);
  });

  it('postular crea la postulación y su primer estado "Postulado"', () => {
    const r = dataReducer(crearDatosIniciales(), { type: 'postular', id_candidato: 4, id_detalle: 2, fecha: '2026-11-01T10:00:00' });
    const nueva = r.postulaciones.at(-1);
    expect(nueva).toMatchObject({ id_postulacion: 4, id_candidato: 4, id_detalle: 2 });
    expect(r.historial.at(-1)).toMatchObject({ id_postulacion: 4, id_estado: 1 });
  });

  it('cambiarEstado agrega un registro al historial sin borrar los anteriores', () => {
    const antes = crearDatosIniciales();
    const r = dataReducer(antes, { type: 'cambiarEstado', id_postulacion: 1, id_estado: 4, fecha: '2026-11-01T11:00:00' });
    expect(r.historial).toHaveLength(antes.historial.length + 1);
    expect(r.historial.filter((h) => h.id_postulacion === 1)).toHaveLength(3);
  });

  const archivo = (nombre, categoria = 'Currículum') => ({ categoria, nombre_archivo: nombre, tipo_mime: 'application/pdf', tamano: 10, contenido: 'data:x' });

  it('crearCandidato guarda el candidato y sus documentos', () => {
    const antes = crearDatosIniciales();
    const r = dataReducer(antes, { type: 'crearCandidato', datos: { nombre: 'Ana' }, archivos: [archivo('cv.pdf')], fecha: '2026-11-01T10:00:00' });
    expect(r.candidatos.at(-1)).toMatchObject({ id_candidato: 5, nombre: 'Ana' });
    expect(r.documentos.at(-1)).toMatchObject({ id_documento: 3, id_candidato: 5, id_evaluacion: null, nombre_archivo: 'cv.pdf' });
  });

  it('agregarDocumentos y eliminarDocumento', () => {
    const base = crearDatosIniciales();
    const r = dataReducer(base, { type: 'agregarDocumentos', archivos: [archivo('a.pdf'), archivo('b.docx')], dueno: { id_candidato: 2 }, fecha: 'f' });
    expect(r.documentos.map((d) => d.id_documento)).toEqual([1, 2, 3, 4]);
    expect(dataReducer(r, { type: 'eliminarDocumento', id: 3 }).documentos.map((d) => d.id_documento)).toEqual([1, 2, 4]);
  });

  it('registrarEvaluacion guarda la evaluación con sus documentos de evaluación', () => {
    const r = dataReducer(crearDatosIniciales(), {
      type: 'registrarEvaluacion', datos: { id_entrevista: 2, id_empleado: 3, calificacion: 70, comentarios: '' },
      archivos: [archivo('prueba.pdf', 'Prueba técnica')], fecha: 'f',
    });
    expect(r.evaluaciones.at(-1).id_evaluacion).toBe(2);
    expect(r.documentos.at(-1)).toMatchObject({ id_evaluacion: 2, id_candidato: null, categoria: 'Prueba técnica' });
  });

  it('postularPublico crea el candidato web, su CV, la postulación y el historial', () => {
    const r = dataReducer(crearDatosIniciales(), {
      type: 'postularPublico', persona: { nombre: 'Web', apellido: 'Nuevo', email: 'web@correo.test', telefono: '', direccion: '' },
      id_detalle: 3, archivos: [archivo('cv.pdf')], fecha: '2026-11-01T10:00:00',
    });
    expect(r.candidatos.at(-1)).toMatchObject({ id_candidato: 5, origen: 'Postulación web' });
    expect(r.documentos.at(-1).id_candidato).toBe(5);
    expect(r.postulaciones.at(-1)).toMatchObject({ id_candidato: 5, id_detalle: 3 });
    expect(r.historial.at(-1)).toMatchObject({ id_estado: 1 });
  });

  it('postularPublico reutiliza al candidato si el email ya existe', () => {
    const antes = crearDatosIniciales();
    const r = dataReducer(antes, {
      type: 'postularPublico', persona: { nombre: 'Valentina', apellido: 'Rojas', email: 'VALENTINA.ROJAS@correo.test' },
      id_detalle: 2, archivos: [archivo('cv2.pdf')], fecha: 'f',
    });
    expect(r.candidatos).toHaveLength(antes.candidatos.length);
    expect(r.postulaciones.at(-1).id_candidato).toBe(1);
    expect(r.documentos.at(-1).id_candidato).toBe(1);
  });

  it('reemplazar sustituye todo el estado y una acción desconocida lo deja igual', () => {
    const base = crearDatosIniciales();
    expect(dataReducer(base, { type: 'reemplazar', estado: { x: 1 } })).toEqual({ x: 1 });
    expect(dataReducer(base, { type: 'no-existe' })).toBe(base);
  });
});
