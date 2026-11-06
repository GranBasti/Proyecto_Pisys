import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import { buscarPor, documentosDeCandidato, estadoActual, etiquetaOferta, evaluacionesDePostulacion, formatearFecha, historialDe, nombreCompleto } from '../services/selectores.js';
import ListaDocumentos from '../components/ListaDocumentos.jsx';
import FormField from '../components/FormField.jsx';
import Mensaje from '../components/Mensaje.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Timeline from '../components/Timeline.jsx';

// Detalle de una postulación: datos, línea de tiempo (RF-16) y cambio de estado (RF-15)
export default function PostulacionDetallePage() {
  const { id } = useParams();
  const { datos, cambiarEstado } = useData();
  const [estadoNuevo, setEstadoNuevo] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const post = buscarPor(datos.postulaciones, 'id_postulacion', id);
  if (!post) {
    return (
      <>
        <PageHeader titulo="Postulación no encontrada" />
        <Link to="/postulaciones">Volver a postulaciones</Link>
      </>
    );
  }
  const candidato = buscarPor(datos.candidatos, 'id_candidato', post.id_candidato);
  const oferta = etiquetaOferta(datos, buscarPor(datos.detalles, 'id_detalle', post.id_detalle));
  const actual = estadoActual(datos, post.id_postulacion);
  const evaluaciones = evaluacionesDePostulacion(datos, post.id_postulacion);

  const enviar = (e) => {
    e.preventDefault();
    const r = cambiarEstado(post.id_postulacion, estadoNuevo);
    if (!r.ok) { setError(r.error); setAviso(''); return; }
    setError('');
    setAviso('Estado actualizado.');
    setEstadoNuevo('');
  };

  return (
    <>
      <PageHeader titulo={`Postulación #${post.id_postulacion}`} descripcion={`${nombreCompleto(candidato)} · ${oferta}`}>
        <Link to="/postulaciones" className="btn btn-outline-secondary btn-sm">← Volver</Link>
      </PageHeader>
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card"><div className="card-body">
            <h2 className="h5">Datos</h2>
            <p className="mb-1"><strong>Candidato:</strong> <Link to={`/candidatos/${candidato?.id_candidato}`}>{nombreCompleto(candidato)}</Link></p>
            <p className="mb-1"><strong>Email:</strong> {candidato?.email}</p>
            <p className="mb-1"><strong>Teléfono:</strong> {candidato?.telefono || '—'}</p>
            <p className="mb-1"><strong>Dirección:</strong> {candidato?.direccion || '—'}</p>
            <p className="mb-1"><strong>Origen:</strong> {candidato?.origen || '—'}</p>
            <p className="mb-1"><strong>Fecha de postulación:</strong> {formatearFecha(post.fecha_postulacion)}</p>
            <p className="mb-0"><strong>Estado actual:</strong> <StatusBadge nombre={actual?.nombre_estado} /></p>
          </div></div>
          <div className="card mt-3"><div className="card-body">
            <h2 className="h5">Documentos del postulante</h2>
            <ListaDocumentos documentos={documentosDeCandidato(datos, post.id_candidato)} />
          </div></div>
          <div className="card mt-3"><div className="card-body">
            <h2 className="h5">Cambiar estado</h2>
            <form onSubmit={enviar} noValidate>
              <FormField id="nuevo-estado" label="Nuevo estado" as="select" value={estadoNuevo} onChange={(e) => setEstadoNuevo(e.target.value)} error={error}>
                <option value="">Selecciona un estado…</option>
                {datos.estados.map((s) => <option key={s.id_estado} value={s.id_estado}>{s.nombre_estado}</option>)}
              </FormField>
              <Mensaje>{aviso}</Mensaje>
              <button type="submit" className="btn btn-success">Cambiar estado</button>
            </form>
          </div></div>
        </div>
        <div className="col-lg-7">
          <div className="card"><div className="card-body">
            <h2 className="h5">Línea de tiempo</h2>
            <Timeline eventos={historialDe(datos, post.id_postulacion)} />
          </div></div>
          <div className="card mt-3"><div className="card-body">
            <h2 className="h5">Evaluaciones</h2>
            {evaluaciones.length === 0 ? <p className="text-secondary small mb-0">Sin evaluaciones registradas.</p> : evaluaciones.map((ev) => (
              <div key={ev.id_evaluacion} className="mb-3" data-testid="evaluacion">
                <strong>{ev.calificacion}</strong> / 100 · {formatearFecha(ev.fecha_entrevista)} · {ev.evaluador}
                <div className="text-secondary small">{ev.comentarios || 'Sin comentarios.'}</div>
                <ListaDocumentos documentos={ev.documentos} vacio="Sin documentos de evaluación." />
              </div>
            ))}
          </div></div>
        </div>
      </div>
    </>
  );
}
