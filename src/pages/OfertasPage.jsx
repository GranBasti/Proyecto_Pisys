import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import { hoy } from '../data/seed.js';
import SearchBar from '../components/SearchBar.jsx';
import { normalizar } from '../services/rules.js';
import { formatearFecha, ofertasPublicas } from '../services/selectores.js';

// Sitio público: listado de cargos ofertados en solicitudes publicadas
export default function OfertasPage() {
  const { datos } = useData();
  const [busqueda, setBusqueda] = useState('');
  const q = normalizar(busqueda);
  const ofertas = ofertasPublicas(datos, hoy()).filter((o) =>
    !q || normalizar(`${o.cargo?.nombre_cargo} ${o.solicitud.titulo} ${o.solicitud.ubicacion}`).includes(q)
  );

  return (
    <>
      <section className="hero mb-4">
        <h1 className="display-6 mb-2">Trabaja con nosotros</h1>
        <p className="lead mb-0">Somos una empresa dedicada a la comercialización de salmón. Revisa nuestras ofertas y postula adjuntando tu currículum.</p>
      </section>
      <SearchBar valor={busqueda} onChange={setBusqueda} etiqueta="Buscar ofertas" placeholder="Buscar por cargo o ubicación…" />
      {ofertas.length === 0 ? (
        <div className="alert alert-secondary" role="status">No hay ofertas disponibles por ahora.</div>
      ) : (
        <div className="row g-3">
          {ofertas.map(({ detalle, solicitud, cargo }) => (
            <div className="col-md-6" key={detalle.id_detalle}>
              <article className="card h-100 oferta-card" data-testid="oferta">
                <div className="card-body d-flex flex-column">
                  <h2 className="h5">{cargo?.nombre_cargo}</h2>
                  <p className="text-secondary small mb-2">
                    {solicitud.titulo}{solicitud.ubicacion ? ` · ${solicitud.ubicacion}` : ''}
                  </p>
                  <p className="flex-grow-1">{detalle.descripcion || solicitud.descripcion}</p>
                  <div className="d-flex justify-content-between align-items-center">
                    <small className="text-secondary">
                      {solicitud.fecha_cierre ? `Postula hasta el ${formatearFecha(solicitud.fecha_cierre)}` : 'Postulación abierta'}
                    </small>
                    <Link to={`/ofertas/${detalle.id_detalle}`} className="btn btn-success btn-sm" aria-label={`Ver oferta ${cargo?.nombre_cargo}`}>Ver oferta</Link>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
