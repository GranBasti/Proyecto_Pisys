// Carpeta del postulante: sus datos, documentos adjuntos, postulaciones, pruebas, informes de IA y actividad en un solo lugar.
import { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Campo, Confirmar, DataState, EstadoBadge } from './ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { api, erroresPorCampo, guardarDocumento, mensajeDeError } from '../lib/api.js';
import { fechaCorta, fechaHora, plural, tamanoLegible } from '../lib/format.js';
import { Link } from '../lib/router.jsx';

export const CATEGORIAS_DOCUMENTO = ['Certificado', 'Carta de recomendación', 'Antecedentes', 'Otro', 'Currículum'];
const ACCIONES = {
  SUBE_DOCUMENTO: 'Se subió un documento',
  ELIMINA_DOCUMENTO: 'Se quitó un documento',
  DESCARGA_DOCUMENTO: 'Se descargó un documento',
  CAMBIO_ESTADO: 'Cambió el estado de la postulación',
  ASIGNA_PRUEBA: 'Se asignó una prueba',
  GENERA_INFORME: 'Se generó un informe de IA',
};

function SubirDocumento({ idCandidato, postulaciones, onListo }) {
  const toast = useToast();
  const archivo = useRef(null);
  const [categoria, setCategoria] = useState('Certificado');
  const [idPostulacion, setIdPostulacion] = useState('');
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    const f = archivo.current?.files?.[0];
    if (!f) { setErrores({ archivo: 'Elige el archivo que quieres subir.' }); return; }
    const form = new FormData();
    form.append('categoria', categoria);
    if (idPostulacion) form.append('idPostulacion', idPostulacion);
    form.append('archivo', f);
    setEnviando(true);
    try {
      await api.subir(`/api/candidatos/${idCandidato}/documentos`, form);
      toast.ok('Documento guardado en la carpeta.');
      setErrores({});
      archivo.current.value = '';
      onListo();
    } catch (err) {
      const porCampo = erroresPorCampo(err);
      setErrores(Object.keys(porCampo).length ? porCampo : { archivo: mensajeDeError(err) });
    } finally { setEnviando(false); }
  };

  return (
    <form className="carpeta-subir" onSubmit={enviar} noValidate aria-label="Subir documento">
      <Campo id="doc-categoria" etiqueta="Tipo de documento" error={errores.categoria}>
        <select id="doc-categoria" className="form-select" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          {CATEGORIAS_DOCUMENTO.map((c) => <option key={c}>{c}</option>)}
        </select>
      </Campo>
      <Campo id="doc-postulacion" etiqueta="Postulación (opcional)" error={errores.idPostulacion}>
        <select id="doc-postulacion" className="form-select" value={idPostulacion} onChange={(e) => setIdPostulacion(e.target.value)}>
          <option value="">Toda la carpeta</option>
          {postulaciones.map((p) => <option key={p.id} value={p.id}>#{p.id} · {p.cargo}</option>)}
        </select>
      </Campo>
      <Campo id="doc-archivo" etiqueta="Archivo (PDF, Word, PNG o JPG)" error={errores.archivo}>
        <input id="doc-archivo" ref={archivo} type="file" className="form-control" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" />
      </Campo>
      <div className="campo"><button type="submit" className="btn btn-primary w-100" disabled={enviando}><Icon nombre="subir" tamano={17} />{enviando ? 'Subiendo…' : 'Subir a la carpeta'}</button></div>
    </form>
  );
}

export default function CarpetaPostulante({ idCandidato, onCambio }) {
  const toast = useToast();
  const { datos: c, error, cargando, recargar } = useCarga(() => api.get(`/api/candidatos/${idCandidato}/carpeta`), [idCandidato]);
  const [aQuitar, setAQuitar] = useState(null);
  const [quitando, setQuitando] = useState(false);

  const bajar = async (d) => {
    try { await guardarDocumento(d.id, d.nombreArchivo); } catch (err) { toast.error(mensajeDeError(err)); }
  };
  const quitar = async () => {
    setQuitando(true);
    try {
      await api.del(`/api/documentos/${aQuitar.id}`);
      toast.ok('Documento quitado de la carpeta.');
      setAQuitar(null);
      recargar();
      onCambio?.();
    } catch (err) { toast.error(mensajeDeError(err)); setAQuitar(null); } finally { setQuitando(false); }
  };
  const listo = () => { recargar(); onCambio?.(); };

  return (
    <section className="tarjeta" id="carpeta" aria-labelledby="titulo-carpeta">
      <h2 id="titulo-carpeta">Carpeta del postulante</h2>
      <DataState cargando={cargando} error={error} onReintentar={recargar}>
        {c && (
          <>
            <p className="texto-suave small">Almacenamiento interno privado: los archivos solo se descargan desde aquí y cada descarga queda registrada. {c.carpeta && <>Carpeta <code>{c.carpeta.nombre}</code>.</>}</p>
            <div className="carpeta-resumen">
              <div className="post-dato"><b>{c.resumenDocumentos.total}</b><span>{c.resumenDocumentos.total === 1 ? 'Documento' : 'Documentos'}</span></div>
              <div className="post-dato"><b>{tamanoLegible(c.resumenDocumentos.bytes)}</b><span>Espacio usado</span></div>
              <div className="post-dato"><b>{c.postulaciones.length}</b><span>{c.postulaciones.length === 1 ? 'Postulación' : 'Postulaciones'}</span></div>
            </div>

            <h3 className="h6">Documentos adjuntos</h3>
            {c.documentos.length === 0 ? <p className="texto-suave">Aún no hay documentos en la carpeta.</p> : (
              <ul className="carpeta-docs">
                {c.documentos.map((d) => (
                  <li key={d.id}>
                    <Icon nombre="archivo" tamano={20} />
                    <div className="min-w-0 flex-grow-1">
                      <div className="text-truncate">{d.nombreArchivo}</div>
                      <div className="small texto-suave">{d.categoria} · {tamanoLegible(d.tamano)} · {fechaCorta(d.fechaCarga)}{d.idPostulacion ? ` · Postulación #${d.idPostulacion}` : ''}</div>
                    </div>
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => bajar(d)} aria-label={`Descargar ${d.nombreArchivo}`}><Icon nombre="bajar" tamano={16} />Descargar</button>
                    {d.categoria !== 'Currículum' && <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setAQuitar(d)} aria-label={`Quitar ${d.nombreArchivo}`}><Icon nombre="basura" tamano={16} /></button>}
                  </li>
                ))}
              </ul>
            )}
            <SubirDocumento idCandidato={idCandidato} postulaciones={c.postulaciones} onListo={listo} />

            <h3 className="h6 mt-4">Postulaciones, pruebas e informes</h3>
            {c.postulaciones.length === 0 ? <p className="texto-suave mb-0">Todavía no está vinculado a ninguna oferta.</p> : (
              <ul className="carpeta-docs">
                {c.postulaciones.map((p) => (
                  <li key={p.id}>
                    <div className="flex-grow-1">
                      <Link to={`/postulaciones/${p.id}`}>{p.cargo || `Postulación #${p.id}`}</Link>
                      <div className="small texto-suave">
                        {plural(p.entrevistas, 'entrevista', 'entrevistas')} · {plural(p.pruebas.completadas, 'prueba respondida', 'pruebas respondidas')}{p.pruebas.pendientes ? ` (${p.pruebas.pendientes} pendiente${p.pruebas.pendientes === 1 ? '' : 's'})` : ''} · {plural(p.informes.length, 'informe de IA', 'informes de IA')}
                      </div>
                    </div>
                    <EstadoBadge estado={p.estado} />
                  </li>
                ))}
              </ul>
            )}

            {c.actividad.length > 0 && (
              <>
                <h3 className="h6 mt-4">Actividad reciente</h3>
                <ul className="carpeta-actividad">
                  {c.actividad.map((a, i) => <li key={`${a.fecha}-${i}`}><time dateTime={a.fecha}>{fechaHora(a.fecha)}</time><span>{ACCIONES[a.accion] || a.accion} · postulación #{a.idPostulacion}</span></li>)}
                </ul>
              </>
            )}
          </>
        )}
      </DataState>
      {aQuitar && <Confirmar titulo="Quitar documento" mensaje={`¿Quitar "${aQuitar.nombreArchivo}" de la carpeta? El archivo se elimina del almacenamiento.`} textoConfirmar="Quitar" peligro ocupado={quitando} onConfirmar={quitar} onCancelar={() => setAQuitar(null)} />}
    </section>
  );
}
