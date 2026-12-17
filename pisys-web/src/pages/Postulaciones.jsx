// Postulaciones en tarjetas, con filtro por estado y búsqueda.
import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, Buscador, DataState, EncabezadoPagina, EstadoBadge, Pagination, Pestanas, Vacio } from '../components/ui.jsx';
import { useCarga, useRetraso } from '../hooks/useCarga.js';
import { api } from '../lib/api.js';
import { fechaCorta, plural } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { esAnalista } from '../lib/permisos.js';
import { Link, useQuery } from '../lib/router.jsx';

/** Una persona postulando a una oferta, con todo lo que se sabe de ella organizado en secciones. */
export function FichaPostulacion({ p, analista }) {
  const nombre = `${p.candidato.nombre} ${p.candidato.apellido}`;
  const pr = p.pruebas || { pendientes: 0, completadas: 0 };
  return (
    <article className="post-ficha" aria-label={`Postulación de ${nombre}`}>
      <header className="post-ficha-cabecera">
        <Avatar nombre={nombre} tamano={44} />
        <div>
          <h3><Link to={`/postulaciones/${p.id}`}>{nombre}</Link></h3>
          <div className="detalle">{p.oferta.cargo} · {p.oferta.ubicacion}</div>
        </div>
        <EstadoBadge estado={p.estado} />
      </header>

      <section className="post-seccion" aria-label="Contacto">
        <h4><Icon nombre="usuario" tamano={14} />Contacto</h4>
        <ul>
          <li><Icon nombre="sobre" tamano={15} />{p.candidato.email}</li>
          <li><Icon nombre="telefono" tamano={15} />{p.candidato.telefono || 'Sin teléfono'}</li>
        </ul>
        {p.candidato.habilidades?.length > 0 && <div className="mt-2">{p.candidato.habilidades.map((h) => <span className="chip" key={h}>{h}</span>)}</div>}
      </section>

      <section className="post-seccion" aria-label="Proceso">
        <h4><Icon nombre="calendario" tamano={14} />Proceso de selección</h4>
        <div className="rejilla-datos">
          <div className="post-dato"><b>{p.entrevistas}</b><span>{p.entrevistas === 1 ? 'Entrevista' : 'Entrevistas'}</span></div>
          <div className="post-dato"><b>{p.promedioEvaluaciones ?? '—'}</b><span>Evaluación promedio</span></div>
        </div>
        {p.proximaEntrevista && <p className="small mb-0 mt-2"><Icon nombre="reloj" tamano={14} /> Próxima: {fechaCorta(p.proximaEntrevista.fecha)} {p.proximaEntrevista.hora}</p>}
      </section>

      <section className="post-seccion" aria-label="Pruebas e informes">
        <h4><Icon nombre="matraz" tamano={14} />Pruebas e informes de IA</h4>
        <div className="rejilla-datos">
          <div className="post-dato"><b>{pr.completadas}</b><span>{pr.completadas === 1 ? 'Prueba respondida' : 'Pruebas respondidas'}{pr.pendientes > 0 ? ` · ${pr.pendientes} pendiente${pr.pendientes === 1 ? '' : 's'}` : ''}</span></div>
          <div className="post-dato"><b>{p.informesIA ?? 0}</b><span>{p.informesIA === 1 ? 'Informe de IA' : 'Informes de IA'}</span></div>
        </div>
      </section>

      <section className="post-seccion" aria-label="Documentos">
        <h4><Icon nombre="archivo" tamano={14} />Documentos</h4>
        <ul>
          <li><Icon nombre={p.tieneCv ? 'check' : 'alerta'} tamano={15} />{p.tieneCv ? 'Con CV' : 'Sin CV'} · {plural(p.documentos ?? 0, 'documento', 'documentos')} en su carpeta</li>
        </ul>
      </section>

      <footer className="post-ficha-pie">
        <span>Postuló el {fechaCorta(p.fechaPostulacion)}</span>
        <span className="ms-auto">
          {analista && <Link to={`/candidatos/${p.candidato.id}`} className="btn btn-sm btn-outline-secondary"><Icon nombre="archivo" tamano={14} />Carpeta</Link>}
          <Link to={`/postulaciones/${p.id}`} className="btn btn-sm btn-primary">Abrir</Link>
        </span>
      </footer>
    </article>
  );
}

const PESTANAS = [{ id: '', etiqueta: 'Todas' }, ...['Postulado', 'En Revisión', 'Aprobado', 'Rechazado'].map((e) => ({ id: e, etiqueta: e }))];

export default function Postulaciones() {
  const { usuario } = useAuth();
  const analista = esAnalista(usuario);
  const [params, cambiar] = useQuery();
  const estado = params.get('estado') || '';
  const q = params.get('q') || '';
  const pagina = Number(params.get('pagina') || 1);
  const [texto, setTexto] = useState(q);
  const retrasado = useRetraso(texto);

  useEffect(() => { if (retrasado !== q) cambiar({ q: retrasado, pagina: undefined }); }, [retrasado]); // eslint-disable-line react-hooks/exhaustive-deps

  const { datos, error, cargando, recargar } = useCarga(() => api.get('/api/postulaciones', { estado, q, pagina, porPagina: 12 }), [estado, q, pagina]);

  return (
    <>
      <EncabezadoPagina titulo="Postulaciones" subtitulo="Cada tarjeta reúne a una persona: contacto, proceso, pruebas, informes y documentos. Ábrela para revisar y decidir." />
      <Pestanas items={PESTANAS} activa={estado} onCambiar={(id) => cambiar({ estado: id, pagina: undefined })} />
      <div className="barra-filtros"><Buscador valor={texto} onCambiar={setTexto} placeholder="Buscar por candidato o cargo" etiqueta="Buscar postulaciones" /></div>
      <DataState
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        vacio={datos && datos.datos.length === 0 ? <Vacio icono="bandeja" titulo="No hay postulaciones en esta vista" texto="Cambia el estado o la búsqueda. Las nuevas postulaciones del portal aparecen aquí." /> : null}
      >
        {datos && (
          <>
            <div className="rejilla rejilla-fichas">
              {datos.datos.map((p) => <FichaPostulacion key={p.id} p={p} analista={analista} />)}
            </div>
            <Pagination pagina={datos.pagina} paginas={datos.paginas} onCambiar={(p) => cambiar({ pagina: p })} />
          </>
        )}
      </DataState>
    </>
  );
}
