import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import { buscarPor, estadoActual, etiquetaOferta, formatearFecha, nombreCompleto } from '../services/selectores.js';
import DataTable from '../components/DataTable.jsx';
import FormField from '../components/FormField.jsx';
import Mensaje from '../components/Mensaje.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function PostulacionesPage() {
  const { datos, postular } = useData();
  const [form, setForm] = useState({ id_candidato: '', id_detalle: '' });
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState('');
  const [filtro, setFiltro] = useState('');

  const enviar = (e) => {
    e.preventDefault();
    const r = postular(form.id_candidato, form.id_detalle);
    if (!r.ok) { setErrores(r.errores); setAviso(''); return; }
    setErrores({});
    setAviso('Postulación registrada con estado inicial "Postulado".');
    setForm({ id_candidato: '', id_detalle: '' });
  };

  const filas = datos.postulaciones
    .map((p) => ({
      ...p,
      candidato: nombreCompleto(buscarPor(datos.candidatos, 'id_candidato', p.id_candidato)),
      oferta: etiquetaOferta(datos, buscarPor(datos.detalles, 'id_detalle', p.id_detalle)),
      estado: estadoActual(datos, p.id_postulacion),
    }))
    .filter((p) => !filtro || String(p.estado?.id_estado) === filtro);

  return (
    <>
      <PageHeader titulo="Postulaciones" descripcion="Vincula candidatos con cargos ofertados y sigue su estado." />
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h2 className="h5">Nueva postulación</h2>
            <form onSubmit={enviar} noValidate>
              <FormField id="id_candidato" label="Candidato" as="select" value={form.id_candidato} onChange={(e) => setForm({ ...form, id_candidato: e.target.value })} error={errores.id_candidato}>
                <option value="">Selecciona un candidato…</option>
                {datos.candidatos.map((c) => <option key={c.id_candidato} value={c.id_candidato}>{nombreCompleto(c)}</option>)}
              </FormField>
              <FormField id="id_detalle" label="Cargo ofertado" as="select" value={form.id_detalle} onChange={(e) => setForm({ ...form, id_detalle: e.target.value })} error={errores.id_detalle}>
                <option value="">Selecciona un cargo…</option>
                {datos.detalles.map((d) => <option key={d.id_detalle} value={d.id_detalle}>{etiquetaOferta(datos, d)}</option>)}
              </FormField>
              <Mensaje>{aviso}</Mensaje>
              <button type="submit" className="btn btn-success">Postular</button>
            </form>
          </div></div>
        </div>
        <div className="col-lg-8">
          <div className="card"><div className="card-body">
            <FormField id="filtro-estado" label="Filtrar por estado" as="select" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="">Todos</option>
              {datos.estados.map((s) => <option key={s.id_estado} value={s.id_estado}>{s.nombre_estado}</option>)}
            </FormField>
            <DataTable
              claveFila="id_postulacion"
              filas={filas}
              vacio="No hay postulaciones para mostrar."
              columnas={[
                { clave: 'candidato', titulo: 'Candidato' },
                { clave: 'oferta', titulo: 'Cargo' },
                { clave: 'fecha', titulo: 'Fecha', render: (p) => formatearFecha(p.fecha_postulacion) },
                { clave: 'estado', titulo: 'Estado', render: (p) => <StatusBadge nombre={p.estado?.nombre_estado} /> },
                { clave: 'acciones', titulo: '', render: (p) => <Link className="btn btn-outline-success btn-sm" to={`/postulaciones/${p.id_postulacion}`} aria-label={`Ver detalle de ${p.candidato}`}>Ver detalle</Link> },
              ]}
            />
          </div></div>
        </div>
      </div>
    </>
  );
}
