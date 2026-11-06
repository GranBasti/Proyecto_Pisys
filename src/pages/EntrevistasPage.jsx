import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { ADMIN } from '../data/menu.js';
import { hoy } from '../data/seed.js';
import { entrevistasConDetalle, etiquetaPostulacion, formatearFecha, nombreCompleto } from '../services/selectores.js';
import DataTable from '../components/DataTable.jsx';
import FormField from '../components/FormField.jsx';
import Mensaje from '../components/Mensaje.jsx';
import PageHeader from '../components/PageHeader.jsx';

// Programar entrevistas (RF-18) y ver la agenda (RF-19)
export default function EntrevistasPage() {
  const { datos, programarEntrevista } = useData();
  const { usuario } = useAuth();
  const [form, setForm] = useState({ id_postulacion: '', id_empleado: '', fecha_entrevista: '' });
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState('');

  const enviar = (e) => {
    e.preventDefault();
    const r = programarEntrevista(form);
    if (!r.ok) { setErrores(r.errores); setAviso(''); return; }
    setErrores({});
    setAviso('Entrevista programada.');
    setForm({ id_postulacion: '', id_empleado: '', fecha_entrevista: '' });
  };

  const esAdmin = usuario.nombre_rol === ADMIN;
  const agenda = entrevistasConDetalle(datos).filter((e) => esAdmin || e.id_empleado === usuario.id_empleado);

  return (
    <>
      <PageHeader titulo="Entrevistas" descripcion={esAdmin ? 'Agenda de todas las entrevistas.' : 'Tu agenda de entrevistas.'} />
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h2 className="h5">Programar entrevista</h2>
            <form onSubmit={enviar} noValidate>
              <FormField id="id_postulacion" label="Postulación" as="select" value={form.id_postulacion} onChange={(e) => setForm({ ...form, id_postulacion: e.target.value })} error={errores.id_postulacion}>
                <option value="">Selecciona una postulación…</option>
                {datos.postulaciones.map((p) => <option key={p.id_postulacion} value={p.id_postulacion}>{etiquetaPostulacion(datos, p)}</option>)}
              </FormField>
              <FormField id="id_empleado" label="Entrevistador" as="select" value={form.id_empleado} onChange={(e) => setForm({ ...form, id_empleado: e.target.value })} error={errores.id_empleado}>
                <option value="">Selecciona un entrevistador…</option>
                {datos.empleados.map((emp) => <option key={emp.id_empleado} value={emp.id_empleado}>{nombreCompleto(emp)}</option>)}
              </FormField>
              <FormField id="fecha_entrevista" label="Fecha" type="date" min={hoy()} value={form.fecha_entrevista} onChange={(e) => setForm({ ...form, fecha_entrevista: e.target.value })} error={errores.fecha_entrevista} />
              <Mensaje>{aviso}</Mensaje>
              <button type="submit" className="btn btn-success">Programar</button>
            </form>
          </div></div>
        </div>
        <div className="col-lg-8">
          <div className="card"><div className="card-body">
            <DataTable
              claveFila="id_entrevista"
              filas={agenda}
              vacio="No tienes entrevistas en la agenda."
              columnas={[
                { clave: 'fecha', titulo: 'Fecha', render: (e) => formatearFecha(e.fecha_entrevista) },
                { clave: 'candidato', titulo: 'Candidato' },
                { clave: 'oferta', titulo: 'Cargo' },
                { clave: 'entrevistador', titulo: 'Entrevistador' },
                { clave: 'evaluada', titulo: 'Evaluación', render: (e) => (e.evaluada ? 'Registrada' : 'Pendiente') },
              ]}
            />
          </div></div>
        </div>
      </div>
    </>
  );
}
