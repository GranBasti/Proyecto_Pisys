// Carpeta del postulante: todo lo que el sistema sabe de una persona en un solo lugar (datos, documentos adjuntos,
// postulaciones, pruebas, informes de IA y actividad). Los archivos viven en el almacenamiento interno (disco),
// sus metadatos en Oracle (tabla Documento) y lo demás en MongoDB.
import { randomUUID } from 'node:crypto';
import { conflicto, noEncontrado, validacion } from '../http/errors.js';
import { opcional, s } from '../validation/schema.js';
import { CATEGORIAS_DOCUMENTO } from './constantes.js';
import { meta, nombreSeguro, validarAdjunto } from './documentos.js';
import { reloj } from './util.js';

export const esquemaSubirDocumento = s.objeto({
  categoria: s.enumerado(CATEGORIAS_DOCUMENTO),
  idPostulacion: opcional(s.entero({ min: 1 })),
});

export function crearCarpetas(deps, { documentos, candidatos, postulaciones }) {
  const { sql, docs, almacen, config } = deps;
  const t = reloj(deps);

  async function exigirCandidato(id) {
    const c = await sql.get('candidatos', id);
    if (!c) throw noEncontrado('El candidato no existe.');
    return c;
  }

  return {
    async obtener(idCandidato) {
      const c = await exigirCandidato(idCandidato);
      const ficha = await candidatos.obtener(idCandidato);
      const lista = (await sql.find('documentos', { idCandidato }, { orden: '-id' })).map((d) => ({ ...meta(d), idEvaluacion: d.idEvaluacion ?? null }));
      const porCategoria = {};
      for (const d of lista) porCategoria[d.categoria] = (porCategoria[d.categoria] || 0) + 1;

      const posts = [];
      const actividad = [];
      for (const p of await sql.find('postulaciones', { idCandidato }, { orden: '-id' })) {
        const oferta = await sql.get('ofertas', p.idOferta);
        const cargo = oferta ? (await sql.get('cargos', oferta.idCargo))?.nombre ?? null : null;
        const asignadas = await docs.find('asignaciones', { idPostulacion: p.id });
        const resultados = await docs.find('resultados_pruebas', { idPostulacion: p.id });
        const informes = await docs.find('informes_ia', { idPostulacion: p.id });
        posts.push({
          id: p.id, cargo, estado: await postulaciones.estadoActual(p.id), fechaPostulacion: p.fechaPostulacion,
          entrevistas: await sql.count('entrevistas', { idPostulacion: p.id }),
          pruebas: { pendientes: asignadas.filter((a) => a.estado === 'pendiente').length, completadas: resultados.length },
          informes: informes.map((i) => ({ id: i.id, tipo: i.tipo, fecha: i.fecha, revision: i.revision?.estado ?? null })),
        });
        for (const e of await docs.find('bitacora', { idPostulacion: p.id })) actividad.push({ accion: e.accion, fecha: e.fecha, idPostulacion: p.id });
      }
      actividad.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

      return {
        candidato: { id: c.id, nombre: c.nombre, apellido: c.apellido, email: c.email, telefono: c.telefono, direccion: c.direccion, origen: c.origen, fechaRegistro: c.fechaRegistro },
        perfil: { resumen: ficha.resumen, habilidades: ficha.habilidades },
        carpeta: ficha.carpeta ? { nombre: ficha.carpeta.nombre, fechaCreacion: ficha.carpeta.fechaCreacion } : null,
        documentos: lista,
        resumenDocumentos: { total: lista.length, bytes: lista.reduce((n, d) => n + (d.tamano || 0), 0), porCategoria },
        postulaciones: posts,
        actividad: actividad.slice(0, 15),
      };
    },

    /** Suma un documento a la carpeta (certificado, carta, etc.), opcionalmente ligado a una postulación del candidato. */
    async subir(usuario, idCandidato, { categoria, idPostulacion }, archivo) {
      const c = await exigirCandidato(idCandidato);
      const { ext, mime } = validarAdjunto(archivo, config.maxDocBytes);
      if (idPostulacion) {
        const p = await sql.get('postulaciones', idPostulacion);
        if (!p || p.idCandidato !== idCandidato) throw validacion([{ campo: 'idPostulacion', mensaje: 'La postulación no pertenece a este candidato.' }]);
      }
      const carpeta = await documentos.prepararCarpeta(idCandidato, c.nombre, c.apellido);
      const nombreDisco = `${t.ahoraISO().replace(/[-:.TZ]/g, '').slice(0, 14)}_${randomUUID().slice(0, 6)}${ext}`;
      const ruta = await almacen.guardar(carpeta.nombre, nombreDisco, archivo.datos);
      let fila;
      try {
        fila = await sql.transaction(async (tx) => {
          if (carpeta.nueva) await tx.insert('carpetas', { idCandidato, nombre: carpeta.nombre, ruta: carpeta.nombre, fechaCreacion: t.ahoraISO() });
          return tx.insert('documentos', {
            idCandidato, idEvaluacion: null, idPostulacion: idPostulacion ?? null, categoria, nombreArchivo: nombreSeguro(archivo.nombreArchivo),
            tipoMime: mime, tamano: archivo.datos.length, rutaArchivo: ruta, fechaCarga: t.ahoraISO(),
          });
        });
      } catch (err) {
        await almacen.eliminarArchivo(ruta);
        throw err;
      }
      await docs.insert('bitacora', { accion: 'SUBE_DOCUMENTO', usuarioId: usuario.id, idDocumento: fila.id, idPostulacion: idPostulacion ?? null, fecha: t.ahoraISO() });
      return meta(fila);
    },

    /** El CV original forma parte de la postulación y se conserva; el resto de los adjuntos se puede quitar. */
    async eliminar(usuario, idDocumento) {
      const d = await sql.get('documentos', idDocumento);
      if (!d) throw noEncontrado('El documento no existe.');
      if (d.categoria === 'Currículum') throw conflicto('El currículum forma parte de la postulación y no se puede eliminar.');
      await sql.remove('documentos', idDocumento);
      if (d.rutaArchivo) await almacen.eliminarArchivo(d.rutaArchivo);
      await docs.insert('bitacora', { accion: 'ELIMINA_DOCUMENTO', usuarioId: usuario.id, idDocumento, fecha: t.ahoraISO() });
    },
  };
}
