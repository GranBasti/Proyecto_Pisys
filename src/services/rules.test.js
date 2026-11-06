import { describe, it, expect } from 'vitest';
import { crearDatosIniciales, sumarDias, hoy } from '../data/seed.js';
import {
  esEmailValido, normalizar, validarCambioEstado, validarCatalogo, validarDetalle, validarEliminarCatalogo,
  parsearRequisitos, validarDocumentos, validarEntrevista, validarEvaluacion, validarPersona, validarPostulacion,
  validarPostulacionPublica, validarPublicar, validarQuitarDetalle, validarSolicitud,
} from './rules.js';

const datos = () => crearDatosIniciales();

describe('utilidades', () => {
  it('normalizar quita espacios y pasa a minúsculas', () => {
    expect(normalizar('  HOLA ')).toBe('hola');
    expect(normalizar(null)).toBe('');
  });
  it('esEmailValido acepta correos correctos y rechaza incorrectos', () => {
    expect(esEmailValido('a@b.cl')).toBe(true);
    expect(esEmailValido('sin-arroba')).toBe(false);
    expect(esEmailValido('a@b')).toBe(false);
    expect(esEmailValido('')).toBe(false);
  });
});

describe('catálogos (RF-01, RF-02, RF-03)', () => {
  it('exige nombre', () => {
    const r = validarCatalogo(datos(), 'roles', '   ');
    expect(r.ok).toBe(false);
    expect(r.error).toBe('El nombre es obligatorio.');
  });
  it('respeta el máximo de caracteres de cada catálogo', () => {
    expect(validarCatalogo(datos(), 'roles', 'x'.repeat(51)).ok).toBe(false);
    expect(validarCatalogo(datos(), 'roles', 'x'.repeat(50)).ok).toBe(true);
    expect(validarCatalogo(datos(), 'cargos', 'x'.repeat(100)).ok).toBe(true);
  });
  it('no permite nombres repetidos (sin distinguir mayúsculas)', () => {
    expect(validarCatalogo(datos(), 'estados', 'aprobado').error).toBe('Ya existe un registro con ese nombre.');
  });
  it('permite guardar el mismo nombre al editar el mismo registro', () => {
    expect(validarCatalogo(datos(), 'estados', 'Aprobado', 4).ok).toBe(true);
  });
  it('no se puede eliminar un rol con empleados', () => {
    expect(validarEliminarCatalogo(datos(), 'roles', 3).ok).toBe(false);
  });
  it('no se puede eliminar un estado usado en el historial', () => {
    expect(validarEliminarCatalogo(datos(), 'estados', 1).ok).toBe(false);
  });
  it('no se puede eliminar un cargo ofertado, pero sí uno sin uso', () => {
    expect(validarEliminarCatalogo(datos(), 'cargos', 1).ok).toBe(false);
    const d = datos();
    d.cargos.push({ id_cargo: 9, nombre_cargo: 'Sin uso' });
    expect(validarEliminarCatalogo(d, 'cargos', 9).ok).toBe(true);
  });
});

describe('personas: candidatos y empleados (RF-04, RF-07, RF-09, RF-10)', () => {
  const buenos = { nombre: 'Ana', apellido: 'Díaz', email: 'ana@correo.test', telefono: '', direccion: '' };

  it('acepta datos válidos y limpia espacios', () => {
    const r = validarPersona(datos(), 'candidatos', 'id_candidato', { ...buenos, nombre: '  Ana ' });
    expect(r.ok).toBe(true);
    expect(r.datos.nombre).toBe('Ana');
  });
  it('exige nombre, apellido y email', () => {
    const r = validarPersona(datos(), 'candidatos', 'id_candidato', {});
    expect(r.ok).toBe(false);
    expect(Object.keys(r.errores)).toEqual(expect.arrayContaining(['nombre', 'apellido', 'email']));
  });
  it('rechaza un email con formato inválido', () => {
    const r = validarPersona(datos(), 'candidatos', 'id_candidato', { ...buenos, email: 'abc' });
    expect(r.errores.email).toBe('El formato del email no es válido.');
  });
  it('detecta email duplicado sin distinguir mayúsculas e indica quién lo tiene (RF-10)', () => {
    const r = validarPersona(datos(), 'candidatos', 'id_candidato', { ...buenos, email: 'VALENTINA.ROJAS@correo.test' });
    expect(r.ok).toBe(false);
    expect(r.errores.email).toContain('Valentina Rojas');
  });
  it('al editar, el propio email no cuenta como duplicado', () => {
    const r = validarPersona(datos(), 'candidatos', 'id_candidato', { ...buenos, email: 'valentina.rojas@correo.test' }, 1);
    expect(r.ok).toBe(true);
  });
  it('valida el teléfono si viene informado', () => {
    expect(validarPersona(datos(), 'candidatos', 'id_candidato', { ...buenos, telefono: 'abc' }).errores.telefono).toBeTruthy();
    expect(validarPersona(datos(), 'candidatos', 'id_candidato', { ...buenos, telefono: '+56 9 1234 5678' }).ok).toBe(true);
  });
  it('un empleado necesita un rol existente', () => {
    expect(validarPersona(datos(), 'empleados', 'id_empleado', buenos).errores.id_rol).toBeTruthy();
    expect(validarPersona(datos(), 'empleados', 'id_empleado', { ...buenos, id_rol: 99 }).errores.id_rol).toBeTruthy();
    const r = validarPersona(datos(), 'empleados', 'id_empleado', { ...buenos, id_rol: '2' });
    expect(r.ok).toBe(true);
    expect(r.datos.id_rol).toBe(2);
  });
});

describe('solicitudes de cargos (RF-11, RF-12)', () => {
  const buena = { titulo: 'Equipo Norte', descripcion: '', ubicacion: 'Puerto Montt', fecha_cierre: '', id_evaluador: 2, observacion: '' };

  it('exige título y evaluador', () => {
    const r = validarSolicitud(datos(), { ...buena, titulo: '  ', id_evaluador: '' }, hoy());
    expect(Object.keys(r.errores)).toEqual(expect.arrayContaining(['titulo', 'id_evaluador']));
  });
  it('acepta una solicitud válida y la normaliza', () => {
    const r = validarSolicitud(datos(), { ...buena, titulo: ' Equipo Norte ' }, hoy());
    expect(r.ok).toBe(true);
    expect(r.datos.titulo).toBe('Equipo Norte');
    expect(r.datos.fecha_cierre).toBeNull();
    expect(r.datos.id_evaluador).toBe(2);
  });
  it('limita título (150), descripción y observación (4000)', () => {
    expect(validarSolicitud(datos(), { ...buena, titulo: 'x'.repeat(151) }, hoy()).errores.titulo).toBeTruthy();
    expect(validarSolicitud(datos(), { ...buena, observacion: 'x'.repeat(4001) }, hoy()).errores.observacion).toBeTruthy();
    expect(validarSolicitud(datos(), { ...buena, descripcion: 'x'.repeat(4001) }, hoy()).errores.descripcion).toBeTruthy();
    expect(validarSolicitud(datos(), { ...buena, observacion: 'x'.repeat(4000) }, hoy()).ok).toBe(true);
  });
  it('la fecha de cierre no puede ser pasada', () => {
    expect(validarSolicitud(datos(), { ...buena, fecha_cierre: sumarDias(-1) }, hoy()).errores.fecha_cierre).toBeTruthy();
    expect(validarSolicitud(datos(), { ...buena, fecha_cierre: hoy() }, hoy()).ok).toBe(true);
  });
});

describe('cargos y requisitos de una solicitud', () => {
  const cargo = { id_cargo: 2, descripcion: 'Controla calidad', requisitos: 'Título técnico\nHACCP' };

  it('parsearRequisitos separa por línea, quita viñetas y líneas vacías', () => {
    expect(parsearRequisitos('- Uno\n\n  • Dos  \n* Tres')).toEqual(['Uno', 'Dos', 'Tres']);
    expect(parsearRequisitos('')).toEqual([]);
    expect(parsearRequisitos(['a', ' ', 'b'])).toEqual(['a', 'b']);
  });
  it('exige al menos un requisito', () => {
    expect(validarDetalle(datos(), 1, { ...cargo, requisitos: '  \n ' }).errores.requisitos).toBeTruthy();
  });
  it('limita cada requisito a 300 caracteres y la descripción a 2000', () => {
    expect(validarDetalle(datos(), 1, { ...cargo, requisitos: 'x'.repeat(301) }).errores.requisitos).toBeTruthy();
    expect(validarDetalle(datos(), 1, { ...cargo, descripcion: 'x'.repeat(2001) }).errores.descripcion).toBeTruthy();
  });
  it('no repite un cargo en la misma solicitud', () => {
    expect(validarDetalle(datos(), 1, { ...cargo, id_cargo: 1 }).error).toBe('Ese cargo ya fue agregado a la solicitud.');
    expect(validarDetalle(datos(), 1, { ...cargo, id_cargo: '' }).errores.id_cargo).toBe('Debes seleccionar un cargo.');
  });
  it('acepta un cargo válido con sus requisitos como lista', () => {
    const r = validarDetalle(datos(), 1, cargo);
    expect(r.ok).toBe(true);
    expect(r.datos).toEqual({ id_cargo: 2, descripcion: 'Controla calidad', requisitos: ['Título técnico', 'HACCP'] });
  });
  it('no deja quitar un cargo que ya tiene postulaciones', () => {
    expect(validarQuitarDetalle(datos(), 1).ok).toBe(false);
    expect(validarQuitarDetalle(datos(), 2).ok).toBe(true);
  });
});

describe('publicar una solicitud', () => {
  it('se puede publicar si tiene cargos con requisitos', () => {
    expect(validarPublicar(datos(), 1).ok).toBe(true);
  });
  it('no se publica sin cargos', () => {
    expect(validarPublicar(datos(), 3).error).toBe('Agrega al menos un cargo antes de publicar la solicitud.');
  });
  it('no se publica si un cargo no tiene requisitos', () => {
    const d = datos();
    d.detalles[0].requisitos = [];
    expect(validarPublicar(d, 1).error).toBe('Todos los cargos deben tener requisitos antes de publicar.');
  });
  it('rechaza solicitudes inexistentes', () => {
    expect(validarPublicar(datos(), 99).ok).toBe(false);
  });
});

describe('documentos adjuntos', () => {
  const cv = { categoria: 'Currículum', nombre_archivo: 'cv.pdf', tamano: 1000 };

  it('sin archivos es válido si no se exige currículum', () => {
    expect(validarDocumentos([]).ok).toBe(true);
    expect(validarDocumentos(undefined).ok).toBe(true);
  });
  it('exige un currículum cuando se pide', () => {
    expect(validarDocumentos([], { exigirCV: true }).error).toBe('Debes adjuntar tu currículum (PDF o Word).');
    expect(validarDocumentos([{ ...cv, categoria: 'Otro' }], { exigirCV: true }).ok).toBe(false);
    expect(validarDocumentos([cv], { exigirCV: true }).ok).toBe(true);
  });
  it('solo acepta PDF o Word y hasta 1 MB', () => {
    expect(validarDocumentos([{ ...cv, nombre_archivo: 'virus.exe' }]).ok).toBe(false);
    expect(validarDocumentos([{ ...cv, nombre_archivo: 'cv.DOCX' }]).ok).toBe(true);
    expect(validarDocumentos([{ ...cv, tamano: 1024 * 1024 + 1 }]).ok).toBe(false);
    expect(validarDocumentos([{ ...cv, tamano: 0 }]).ok).toBe(false);
  });
});

describe('postulación pública', () => {
  const persona = { nombre: 'Nuevo', apellido: 'Postulante', email: 'nuevo@correo.test', telefono: '', direccion: '' };
  const cv = { categoria: 'Currículum', nombre_archivo: 'cv.pdf', tamano: 1000 };
  const entrada = { persona, id_detalle: 3, archivos: [cv], acepta: true };

  it('acepta una postulación completa a una oferta publicada', () => {
    expect(validarPostulacionPublica(datos(), entrada, hoy()).ok).toBe(true);
  });
  it('exige currículum y consentimiento', () => {
    const r = validarPostulacionPublica(datos(), { ...entrada, archivos: [], acepta: false }, hoy());
    expect(r.errores.archivos).toBeTruthy();
    expect(r.errores.acepta).toBeTruthy();
  });
  it('valida los datos personales', () => {
    const r = validarPostulacionPublica(datos(), { ...entrada, persona: { ...persona, nombre: '', email: 'x' } }, hoy());
    expect(r.errores.nombre).toBeTruthy();
    expect(r.errores.email).toBeTruthy();
  });
  it('rechaza ofertas no publicadas o inexistentes', () => {
    const d = datos();
    d.solicitudes[1].publicada = false;
    expect(validarPostulacionPublica(d, entrada, hoy()).errores.oferta).toBe('La oferta no está disponible.');
    expect(validarPostulacionPublica(datos(), { ...entrada, id_detalle: 99 }, hoy()).errores.oferta).toBeTruthy();
  });
  it('rechaza ofertas cuyo plazo ya cerró', () => {
    const d = datos();
    d.solicitudes[0].fecha_cierre = sumarDias(-1);
    expect(validarPostulacionPublica(d, { ...entrada, id_detalle: 1 }, hoy()).errores.oferta).toContain('cerró');
  });
  it('un candidato existente puede postular a otro cargo, pero no repetir el mismo', () => {
    const existente = { ...persona, email: 'valentina.rojas@correo.test' };
    expect(validarPostulacionPublica(datos(), { ...entrada, persona: existente, id_detalle: 2 }, hoy()).ok).toBe(true);
    expect(validarPostulacionPublica(datos(), { ...entrada, persona: existente, id_detalle: 1 }, hoy()).errores.email)
      .toBe('Ya existe una postulación con este correo para este cargo.');
  });
});

describe('postulaciones (RF-14, RF-15)', () => {
  it('exige candidato y cargo', () => {
    const r = validarPostulacion(datos(), '', '');
    expect(Object.keys(r.errores)).toEqual(['id_candidato', 'id_detalle']);
  });
  it('no permite postular dos veces al mismo cargo', () => {
    expect(validarPostulacion(datos(), 1, 1).error).toBe('El candidato ya está postulado a este cargo.');
    expect(validarPostulacion(datos(), 4, 1).ok).toBe(true);
  });
  it('no permite cambiar al mismo estado actual', () => {
    // La postulación 1 está "En Revisión" (id 2)
    expect(validarCambioEstado(datos(), 1, 2).ok).toBe(false);
    expect(validarCambioEstado(datos(), 1, 4).ok).toBe(true);
    expect(validarCambioEstado(datos(), 99, 4).ok).toBe(false);
    expect(validarCambioEstado(datos(), 1, '').ok).toBe(false);
  });
});

describe('entrevistas y evaluaciones (RF-18, RF-20)', () => {
  const base = { id_postulacion: 3, id_empleado: 3, fecha_entrevista: sumarDias(5) };

  it('acepta una entrevista válida', () => {
    expect(validarEntrevista(datos(), base, hoy()).ok).toBe(true);
  });
  it('rechaza fechas pasadas', () => {
    expect(validarEntrevista(datos(), { ...base, fecha_entrevista: sumarDias(-1) }, hoy()).errores.fecha_entrevista).toBe('La fecha no puede ser anterior a hoy.');
  });
  it('permite programar para hoy', () => {
    expect(validarEntrevista(datos(), { ...base, fecha_entrevista: hoy() }, hoy()).ok).toBe(true);
  });
  it('avisa si el entrevistador ya tiene otra entrevista ese día', () => {
    const r = validarEntrevista(datos(), { ...base, fecha_entrevista: sumarDias(2) }, hoy());
    expect(r.errores.fecha_entrevista).toBe('El entrevistador ya tiene una entrevista ese día.');
  });
  it('exige todos los campos', () => {
    expect(Object.keys(validarEntrevista(datos(), {}, hoy()).errores)).toHaveLength(3);
  });

  it('evaluación: acepta 0 y 100 y redondea a 2 decimales', () => {
    const e = { id_entrevista: 2, calificacion: '0', comentarios: '' };
    expect(validarEvaluacion(datos(), e).ok).toBe(true);
    expect(validarEvaluacion(datos(), { ...e, calificacion: '100' }).ok).toBe(true);
    expect(validarEvaluacion(datos(), { ...e, calificacion: '85,556' }).calificacion).toBe(85.56);
  });
  it('evaluación: rechaza notas fuera de rango o no numéricas', () => {
    const e = { id_entrevista: 2, comentarios: '' };
    expect(validarEvaluacion(datos(), { ...e, calificacion: '101' }).errores.calificacion).toBe('La calificación debe estar entre 0 y 100.');
    expect(validarEvaluacion(datos(), { ...e, calificacion: '-1' }).ok).toBe(false);
    expect(validarEvaluacion(datos(), { ...e, calificacion: 'abc' }).ok).toBe(false);
    expect(validarEvaluacion(datos(), { ...e, calificacion: '' }).ok).toBe(false);
  });
  it('evaluación: una sola por entrevista', () => {
    expect(validarEvaluacion(datos(), { id_entrevista: 1, calificacion: '80' }).errores.id_entrevista).toBe('Esta entrevista ya tiene una evaluación registrada.');
  });
  it('evaluación: limita los comentarios a 4000 caracteres', () => {
    expect(validarEvaluacion(datos(), { id_entrevista: 2, calificacion: '80', comentarios: 'x'.repeat(4001) }).errores.comentarios).toBeTruthy();
  });
});
