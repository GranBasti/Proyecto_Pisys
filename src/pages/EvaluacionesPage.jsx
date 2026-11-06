import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { entrevistasConDetalle, etiquetaOferta, evaluacionesConDetalle, formatearFecha, ranking } from '../services/selectores.js';
import ListaDocumentos from '../components/ListaDocumentos.jsx';
import SubirArchivos from '../components/SubirArchivos.jsx';
import { CATEGORIAS_EVALUACION } from '../services/documentos.js';
import DataTable from '../components/DataTable.jsx';
import FormField from '../components/FormField.jsx';
import Mensaje from '../components/Mensaje.jsx';
import PageHeader from '../components/PageHeader.jsx';

// Registrar evaluación (RF-20) y ranking por cargo (RF-21)
export default function EvaluacionesPage() {
  const { datos, registrarEvaluacion } = useData();
  const { usuario } = useAuth();
  const [form, setForm] = useState({ id_entrevista: '', calificacion: '', comentarios: '' });
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState('');
  const [oferta, setOferta] = useState('');
  const [archivos, setArchivos] = useState([]);

  const pendientes = entrevistasConDetalle(datos).filter((e) => !e.evaluada);
  const evaluaciones = evaluacionesConDetalle(datos);
  const filasRanking = oferta ? ranking(datos, oferta) : [];

  const enviar = (e) => {
    e.preventDefault();
    const r = registrarEvaluacion({ ...form, id_empleado: usuario.id_empleado }, archivos);
    if (!r.ok) { setErrores(r.errores); setAviso(''); return; }
    setErrores({});
    setAviso('Evaluación registrada.');
    setForm({ id_entrevista: '', calificacion: '', comentarios: '' });
    setArchivos([]);
  };

  return (
    <>
      <PageHeader titulo="Evaluaciones" descripcion="Registra el resultado de cada entrevista y compara candidatos por cargo." />
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h2 className="h5">Registrar evaluación</h2>
            <form onSubmit={enviar} noValidate>
              <FormField id="id_entrevista" label="Entrevista" as="select" value={form.id_entrevista} onChange={(e) => setForm({ ...form, id_entrevista: e.target.value })} error={errores.id_entrevista}>
                <option value="">Selecciona una entrevista…</option>
                {pendientes.map((e) => (
                  <option key={e.id_entrevista} value={e.id_entrevista}>{`${e.candidato} (${formatearFecha(e.fecha_entrevista)})`}</option>
                ))}
              </FormField>
              <FormField id="calificacion" label="Calificación (0 a 100)" type="number" step="0.01" min="0" max="100" value={form.calificacion} onChange={(e) => setForm({ ...form, calificacion: e.target.value })} error={errores.calificacion} />
              <FormField id="comentarios" label="Comentarios" as="textarea" rows={4} value={form.comentarios} onChange={(e) => setForm({ ...form, comentarios: e.target.value })} error={errores.comentarios} />
              <SubirArchivos id="archivos-eval" etiqueta="Documentos de evaluación (pruebas, test psicológicos…)" categorias={CATEGORIAS_EVALUACION} archivos={archivos} onChange={setArchivos} error={errores.archivos} />
              <Mensaje>{aviso}</Mensaje>
              <button type="submit" className="btn btn-success">Guardar evaluación</button>
            </form>
          </div></div>
        </div>
        <div className="col-lg-8">
          <div className="card"><div className="card-body">
            <h2 className="h5">Ranking por cargo</h2>
            <FormField id="oferta" label="Cargo ofertado" as="select" value={oferta} onChange={(e) => setOferta(e.target.value)}>
              <option value="">Selecciona un cargo…</option>
              {datos.detalles.map((d) => <option key={d.id_detalle} value={d.id_detalle}>{etiquetaOferta(datos, d)}</option>)}
            </FormField>
            {oferta && (
              <DataTable
                claveFila="id_postulacion"
                filas={filasRanking}
                vacio="Aún no hay evaluaciones para este cargo."
                columnas={[
                  { clave: 'posicion', titulo: '#' },
                  { clave: 'candidato', titulo: 'Candidato' },
                  { clave: 'calificacion', titulo: 'Calificación' },
                  { clave: 'comentarios', titulo: 'Comentarios' },
                ]}
              />
            )}
          </div></div>
          <div className="card mt-3"><div className="card-body">
            <h2 className="h5">Evaluaciones registradas</h2>
            {evaluaciones.length === 0 ? <p className="text-secondary small mb-0">Aún no hay evaluaciones.</p> : evaluaciones.map((ev) => (
              <div key={ev.id_evaluacion} className="mb-3" data-testid="evaluacion">
                <strong>{ev.candidato}</strong> · {ev.calificacion} / 100 · {formatearFecha(ev.fecha_entrevista)}
                <div className="small text-secondary">{ev.comentarios || 'Sin comentarios.'}</div>
                <ListaDocumentos documentos={ev.documentos} vacio="Sin documentos de evaluación." />
              </div>
            ))}
          </div></div>
        </div>
      </div>
    </>
  );
}
