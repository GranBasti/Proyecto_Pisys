import { Link, useParams } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import { hoy } from '../data/seed.js';
import { buscarPor, formatearFecha, ofertaVigente } from '../services/selectores.js';

// Detalle público de una oferta: descripción y requisitos del cargo
export default function OfertaDetallePage() {
  const { id } = useParams();
  const { datos } = useData();
  const detalle = buscarPor(datos.detalles, 'id_detalle', id);
  const solicitud = detalle && buscarPor(datos.solicitudes, 'id_solicitud', detalle.id_solicitud);

  if (!detalle || !solicitud?.publicada) {
    return (
      <div role="alert">
        <h1 className="h3">Oferta no disponible</h1>
        <p>La oferta que buscas no existe o ya no está publicada.</p>
        <Link to="/ofertas">Ver todas las ofertas</Link>
      </div>
    );
  }
  const cargo = buscarPor(datos.cargos, 'id_cargo', detalle.id_cargo);
  const vigente = ofertaVigente(solicitud, hoy());

  return (
    <>
      <p><Link to="/ofertas">← Todas las ofertas</Link></p>
      <article className="card"><div className="card-body">
        <h1 className="h3">{cargo?.nombre_cargo}</h1>
        <p className="text-secondary">
          {solicitud.titulo}{solicitud.ubicacion ? ` · ${solicitud.ubicacion}` : ''} · Publicada el {formatearFecha(solicitud.fecha_publicacion)}
        </p>
        {solicitud.descripcion && <p>{solicitud.descripcion}</p>}
        {detalle.descripcion && (<><h2 className="h5">Sobre el cargo</h2><p>{detalle.descripcion}</p></>)}
        <h2 className="h5">Requisitos</h2>
        <ul>
          {detalle.requisitos.map((r) => <li key={r}>{r}</li>)}
        </ul>
        {vigente ? (
          <Link to={`/ofertas/${detalle.id_detalle}/postular`} className="btn btn-success">Postular a este cargo</Link>
        ) : (
          <div className="alert alert-warning mb-0" role="status">El plazo de postulación de esta oferta ya cerró ({formatearFecha(solicitud.fecha_cierre)}).</div>
        )}
      </div></article>
    </>
  );
}
