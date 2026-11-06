import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { buscarPor, formatearFecha, nombreCompleto } from '../services/selectores.js';
import FormField from '../components/FormField.jsx';
import Mensaje from '../components/Mensaje.jsx';
import PageHeader from '../components/PageHeader.jsx';

const CARGO_VACIO = { id_cargo: '', descripcion: '', requisitos: '' };
const SOLICITUD_VACIA = { titulo: '', descripcion: '', ubicacion: '', fecha_cierre: '', id_evaluador: '', observacion: '' };

// Cada tarjeta muestra una solicitud de cargos con sus requisitos y permite publicarla (RF-11, RF-12)
function TarjetaSolicitud({ solicitud }) {
  const { datos, agregarCargo, quitarCargo, publicarSolicitud, despublicarSolicitud } = useData();
  const [form, setForm] = useState(CARGO_VACIO);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const evaluador = buscarPor(datos.empleados, 'id_empleado', solicitud.id_evaluador);
  const detalles = datos.detalles.filter((d) => d.id_solicitud === solicitud.id_solicitud);
  const sid = solicitud.id_solicitud;

  const agregar = (e) => {
    e.preventDefault();
    const r = agregarCargo(sid, form);
    if (!r.ok) { setErrores(r.errores ?? {}); return; }
    setErrores({});
    setErrorGeneral('');
    setForm(CARGO_VACIO);
  };
  const quitar = (id) => {
    const r = quitarCargo(id);
    setErrorGeneral(r.ok ? '' : r.error);
  };
  const cambiarPublicacion = () => {
    const r = solicitud.publicada ? despublicarSolicitud(sid) : publicarSolicitud(sid);
    setErrorGeneral(r.ok ? '' : r.error);
  };

  return (
    <div className="card mb-3" data-testid="solicitud">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
          <h2 className="h5 mb-0">{solicitud.titulo}</h2>
          <span className={`badge ${solicitud.publicada ? 'text-bg-success' : 'text-bg-secondary'}`}>
            {solicitud.publicada ? 'Publicada' : 'Borrador'}
          </span>
        </div>
        <p className="text-secondary small mb-2">
          Solicitud #{sid}{solicitud.ubicacion ? ` · ${solicitud.ubicacion}` : ''}
          {solicitud.fecha_cierre ? ` · Cierra el ${formatearFecha(solicitud.fecha_cierre)}` : ''}
        </p>
        {solicitud.descripcion && <p>{solicitud.descripcion}</p>}
        <p className="mb-1"><strong>Evaluador:</strong> {nombreCompleto(evaluador)}</p>
        {solicitud.observacion && <p className="text-secondary">{solicitud.observacion}</p>}

        <h3 className="h6 mt-3">Cargos y requisitos</h3>
        {detalles.length === 0 ? (
          <p className="text-secondary small">Aún no hay cargos en esta solicitud.</p>
        ) : (
          <ul className="list-group mb-3" aria-label={`Cargos de la solicitud ${sid}`}>
            {detalles.map((d) => {
              const nombre = buscarPor(datos.cargos, 'id_cargo', d.id_cargo)?.nombre_cargo ?? 'Cargo';
              return (
                <li key={d.id_detalle} className="list-group-item bg-transparent" data-testid="cargo">
                  <div className="d-flex justify-content-between align-items-start">
                    <strong>{nombre}</strong>
                    <button type="button" className="btn btn-outline-danger btn-sm" aria-label={`Quitar ${nombre} de la solicitud ${sid}`} onClick={() => quitar(d.id_detalle)}>Quitar</button>
                  </div>
                  {d.descripcion && <div className="small text-secondary">{d.descripcion}</div>}
                  <ul className="small mb-0 mt-1">
                    {d.requisitos.map((r) => <li key={r}>{r}</li>)}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={agregar} noValidate className="border-top pt-3">
          <h3 className="h6">Agregar cargo</h3>
          <FormField id={`cargo-${sid}`} label="Cargo" as="select" value={form.id_cargo} onChange={(e) => setForm({ ...form, id_cargo: e.target.value })} error={errores.id_cargo}>
            <option value="">Selecciona un cargo…</option>
            {datos.cargos.map((c) => <option key={c.id_cargo} value={c.id_cargo}>{c.nombre_cargo}</option>)}
          </FormField>
          <FormField id={`desc-cargo-${sid}`} label="Descripción del cargo (opcional)" as="textarea" rows={2} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} error={errores.descripcion} />
          <FormField id={`req-${sid}`} label="Requisitos" as="textarea" rows={3} value={form.requisitos} onChange={(e) => setForm({ ...form, requisitos: e.target.value })} error={errores.requisitos} ayuda="Escribe un requisito por línea." />
          <button type="submit" className="btn btn-success btn-sm" aria-label={`Agregar cargo a la solicitud ${sid}`}>Agregar cargo</button>
        </form>

        <div className="border-top pt-3 mt-3 d-flex flex-wrap align-items-center gap-2">
          <button type="button" className={`btn btn-sm ${solicitud.publicada ? 'btn-outline-secondary' : 'btn-primary'}`} onClick={cambiarPublicacion} aria-label={`${solicitud.publicada ? 'Despublicar' : 'Publicar'} solicitud ${sid}`}>
            {solicitud.publicada ? 'Despublicar' : 'Publicar oferta'}
          </button>
          {solicitud.publicada && detalles[0] && (
            <Link to={`/ofertas/${detalles[0].id_detalle}`} className="small">Ver en el sitio público</Link>
          )}
        </div>
        <Mensaje tipo="danger">{errorGeneral}</Mensaje>
      </div>
    </div>
  );
}

export default function SolicitudesPage() {
  const { datos, crearSolicitud } = useData();
  const { usuario } = useAuth();
  const [form, setForm] = useState(SOLICITUD_VACIA);
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState('');
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const enviar = (e) => {
    e.preventDefault();
    const r = crearSolicitud(form);
    if (!r.ok) { setErrores(r.errores); setAviso(''); return; }
    setErrores({});
    setAviso('Solicitud creada. Agrégale cargos con sus requisitos y luego publícala.');
    setForm(SOLICITUD_VACIA);
  };

  return (
    <>
      <PageHeader titulo="Solicitudes de cargos" descripcion="Define los cargos que necesitas, sus requisitos y publícalos para recibir postulaciones." />
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h2 className="h5">Nueva solicitud</h2>
            <form onSubmit={enviar} noValidate>
              <FormField id="titulo" label="Título" value={form.titulo} onChange={cambiar('titulo')} error={errores.titulo} />
              <FormField id="descripcion" label="Descripción (opcional)" as="textarea" rows={3} value={form.descripcion} onChange={cambiar('descripcion')} error={errores.descripcion} />
              <FormField id="ubicacion" label="Ubicación (opcional)" value={form.ubicacion} onChange={cambiar('ubicacion')} error={errores.ubicacion} />
              <FormField id="fecha_cierre" label="Fecha de cierre (opcional)" type="date" value={form.fecha_cierre} onChange={cambiar('fecha_cierre')} error={errores.fecha_cierre} />
              <FormField id="id_evaluador" label="Evaluador" as="select" value={form.id_evaluador} onChange={cambiar('id_evaluador')} error={errores.id_evaluador}>
                <option value="">Selecciona un evaluador…</option>
                {datos.empleados.map((emp) => (
                  <option key={emp.id_empleado} value={emp.id_empleado}>
                    {nombreCompleto(emp)}{emp.id_empleado === usuario?.id_empleado ? ' (yo)' : ''}
                  </option>
                ))}
              </FormField>
              <FormField id="observacion" label="Observación interna (opcional)" as="textarea" rows={2} value={form.observacion} onChange={cambiar('observacion')} error={errores.observacion} />
              <Mensaje>{aviso}</Mensaje>
              <button type="submit" className="btn btn-success">Crear solicitud</button>
            </form>
          </div></div>
        </div>
        <div className="col-lg-8">
          {datos.solicitudes.length === 0
            ? <div className="alert alert-secondary" role="status">No hay solicitudes registradas.</div>
            : datos.solicitudes.map((s) => <TarjetaSolicitud key={s.id_solicitud} solicitud={s} />)}
        </div>
      </div>
    </>
  );
}
