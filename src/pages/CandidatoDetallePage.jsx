import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import ListaDocumentos from '../components/ListaDocumentos.jsx';
import Mensaje from '../components/Mensaje.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import SubirArchivos from '../components/SubirArchivos.jsx';
import { CATEGORIAS_CANDIDATO } from '../services/documentos.js';
import { buscarPor, documentosDeCandidato, estadoActual, etiquetaOferta, formatearFecha, nombreCompleto } from '../services/selectores.js';

// Ficha del candidato: datos, documentos adjuntos y sus postulaciones
export default function CandidatoDetallePage() {
  const { id } = useParams();
  const { datos, agregarDocumentos, eliminarDocumento } = useData();
  const [archivos, setArchivos] = useState([]);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cand = buscarPor(datos.candidatos, 'id_candidato', id);
  if (!cand) {
    return (
      <>
        <PageHeader titulo="Candidato no encontrado" />
        <Link to="/candidatos">Volver a candidatos</Link>
      </>
    );
  }
  const docs = documentosDeCandidato(datos, cand.id_candidato);
  const postulaciones = datos.postulaciones.filter((p) => p.id_candidato === cand.id_candidato);

  const guardar = (e) => {
    e.preventDefault();
    const r = agregarDocumentos(cand.id_candidato, archivos);
    if (!r.ok) { setError(r.error); setAviso(''); return; }
    setError('');
    setAviso('Documentos guardados.');
    setArchivos([]);
  };

  return (
    <>
      <PageHeader titulo={nombreCompleto(cand)} descripcion={`Candidato #${cand.id_candidato} · ${cand.origen || 'Ingreso interno'}`}>
        <Link to="/candidatos" className="btn btn-outline-secondary btn-sm">← Volver</Link>
      </PageHeader>
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card"><div className="card-body">
            <h2 className="h5">Datos de contacto</h2>
            <p className="mb-1"><strong>Email:</strong> {cand.email}</p>
            <p className="mb-1"><strong>Teléfono:</strong> {cand.telefono || '—'}</p>
            <p className="mb-0"><strong>Dirección:</strong> {cand.direccion || '—'}</p>
          </div></div>
          <div className="card mt-3"><div className="card-body">
            <h2 className="h5">Postulaciones</h2>
            {postulaciones.length === 0 ? <p className="text-secondary small mb-0">Aún no postula a ningún cargo.</p> : (
              <ul className="list-unstyled mb-0">
                {postulaciones.map((p) => (
                  <li key={p.id_postulacion} className="mb-2">
                    <Link to={`/postulaciones/${p.id_postulacion}`}>{etiquetaOferta(datos, buscarPor(datos.detalles, 'id_detalle', p.id_detalle))}</Link>{' '}
                    <StatusBadge nombre={estadoActual(datos, p.id_postulacion)?.nombre_estado} />
                    <div className="small text-secondary">{formatearFecha(p.fecha_postulacion)}</div>
                  </li>
                ))}
              </ul>
            )}
          </div></div>
        </div>
        <div className="col-lg-7">
          <div className="card"><div className="card-body">
            <h2 className="h5">Documentos adjuntos</h2>
            <ListaDocumentos documentos={docs} onEliminar={eliminarDocumento} />
            <hr />
            <form onSubmit={guardar} noValidate>
              <SubirArchivos id="archivos" etiqueta="Agregar documentos" categorias={CATEGORIAS_CANDIDATO} archivos={archivos} onChange={setArchivos} error={error} />
              <Mensaje>{aviso}</Mensaje>
              <button type="submit" className="btn btn-success">Guardar documentos</button>
            </form>
          </div></div>
        </div>
      </div>
    </>
  );
}
