import { describe, it, expect } from 'vitest';
import { crearDatosIniciales, hoy, sumarDias } from '../data/seed.js';
import {
  conteoPorEstado, documentosDeCandidato, estadoActual, etiquetaOferta, evaluacionesConDetalle, evaluacionesDePostulacion,
  formatearFecha, historialDe, nombreCompleto, ofertaVigente, ofertasPublicas, proximasEntrevistas, ranking,
} from './selectores.js';

describe('selectores', () => {
  it('ofertasPublicas lista solo cargos de solicitudes publicadas y vigentes', () => {
    const d = crearDatosIniciales();
    expect(ofertasPublicas(d, hoy()).map((o) => o.detalle.id_detalle).sort()).toEqual([1, 2, 3]);
    d.solicitudes[1].publicada = false;
    expect(ofertasPublicas(d, hoy()).map((o) => o.detalle.id_detalle).sort()).toEqual([1, 2]);
    d.solicitudes[0].fecha_cierre = sumarDias(-1);
    expect(ofertasPublicas(d, hoy())).toEqual([]);
  });

  it('ofertaVigente considera publicación y fecha de cierre', () => {
    expect(ofertaVigente({ publicada: true, fecha_cierre: null }, hoy())).toBe(true);
    expect(ofertaVigente({ publicada: true, fecha_cierre: hoy() }, hoy())).toBe(true);
    expect(ofertaVigente({ publicada: true, fecha_cierre: sumarDias(-1) }, hoy())).toBe(false);
    expect(ofertaVigente({ publicada: false, fecha_cierre: null }, hoy())).toBe(false);
    expect(ofertaVigente(undefined, hoy())).toBe(false);
  });

  it('documentosDeCandidato y evaluaciones traen sus documentos', () => {
    const d = crearDatosIniciales();
    expect(documentosDeCandidato(d, 1).map((x) => x.categoria)).toEqual(['Currículum']);
    expect(documentosDeCandidato(d, 2)).toEqual([]);
    const evs = evaluacionesDePostulacion(d, 1);
    expect(evs).toHaveLength(1);
    expect(evs[0].documentos.map((x) => x.categoria)).toEqual(['Test psicológico']);
    expect(evaluacionesDePostulacion(d, 2)).toEqual([]);
    expect(evaluacionesConDetalle(d)[0]).toMatchObject({ candidato: 'Valentina Rojas', evaluador: 'Paula Reyes' });
  });

  it('nombreCompleto une nombre y apellido', () => {
    expect(nombreCompleto({ nombre: 'Ana', apellido: 'Díaz' })).toBe('Ana Díaz');
    expect(nombreCompleto(undefined)).toBe('—');
  });

  it('historialDe devuelve los estados en orden cronológico', () => {
    const h = historialDe(crearDatosIniciales(), 1);
    expect(h.map((x) => x.estado.nombre_estado)).toEqual(['Postulado', 'En Revisión']);
  });

  it('estadoActual es el último registro del historial (RF-15)', () => {
    const d = crearDatosIniciales();
    expect(estadoActual(d, 1).nombre_estado).toBe('En Revisión');
    expect(estadoActual(d, 2).nombre_estado).toBe('Postulado');
    expect(estadoActual(d, 999)).toBeNull();
  });

  it('etiquetaOferta combina cargo y solicitud', () => {
    const d = crearDatosIniciales();
    expect(etiquetaOferta(d, d.detalles[0])).toBe('Ejecutivo/a de Ventas Internacionales · Equipo Comercial y Exportaciones');
    expect(etiquetaOferta(d, undefined)).toBe('—');
  });

  it('conteoPorEstado cuenta según el estado actual', () => {
    const conteo = Object.fromEntries(conteoPorEstado(crearDatosIniciales()).map((c) => [c.estado.nombre_estado, c.total]));
    expect(conteo).toEqual({ Postulado: 2, 'En Revisión': 1, Rechazado: 0, Aprobado: 0 });
  });

  it('proximasEntrevistas excluye las pasadas', () => {
    const futuras = proximasEntrevistas(crearDatosIniciales(), hoy());
    expect(futuras).toHaveLength(1);
    expect(futuras[0].fecha_entrevista).toBe(sumarDias(2));
  });

  it('ranking ordena por calificación y promedia varias evaluaciones (RF-21)', () => {
    const d = crearDatosIniciales();
    // Segunda entrevista y evaluación para la postulación 2 (cargo 1)
    d.entrevistas.push({ id_entrevista: 3, id_empleado: 3, id_postulacion: 2, fecha_entrevista: sumarDias(-1) });
    d.evaluaciones.push({ id_evaluacion: 2, id_entrevista: 3, id_empleado: 3, calificacion: 90, comentarios: 'Excelente' });
    const r = ranking(d, 1);
    expect(r.map((x) => [x.posicion, x.candidato, x.calificacion])).toEqual([
      [1, 'Matías Soto', 90],
      [2, 'Valentina Rojas', 86.5],
    ]);
    expect(ranking(d, 3)).toEqual([]);
  });

  it('formatearFecha usa dd-mm-aaaa y agrega la hora si existe', () => {
    expect(formatearFecha('2026-11-05')).toBe('05-11-2026');
    expect(formatearFecha('2026-11-05T10:30:00')).toBe('05-11-2026 10:30');
    expect(formatearFecha('')).toBe('—');
  });
});
