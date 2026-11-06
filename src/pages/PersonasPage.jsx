import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../context/DataContext.jsx';
import CamposPersona from '../components/CamposPersona.jsx';
import DataTable from '../components/DataTable.jsx';
import FormField from '../components/FormField.jsx';
import Mensaje from '../components/Mensaje.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import SubirArchivos from '../components/SubirArchivos.jsx';
import { CATEGORIAS_CANDIDATO } from '../services/documentos.js';
import { normalizar } from '../services/rules.js';

const VACIO = { nombre: '', apellido: '', telefono: '', email: '', direccion: '', id_rol: '' };

// Página reutilizable para Candidatos (RF-07..RF-10) y Empleados (RF-04, RF-05).
// tipo = 'candidatos' | 'empleados'
export default function PersonasPage({ tipo }) {
  const esEmpleado = tipo === 'empleados';
  const idKey = esEmpleado ? 'id_empleado' : 'id_candidato';
  const textos = esEmpleado
    ? { titulo: 'Empleados', singular: 'empleado', desc: 'Personal interno que entrevista y evalúa.' }
    : { titulo: 'Candidatos', singular: 'candidato', desc: 'Base de talentos: registra, busca y actualiza candidatos.' };

  const { datos, guardarCandidato, guardarEmpleado } = useData();
  const guardar = esEmpleado ? guardarEmpleado : guardarCandidato;
  const [form, setForm] = useState(VACIO);
  const [editando, setEditando] = useState(null);
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [archivos, setArchivos] = useState([]);

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  const enviar = (e) => {
    e.preventDefault();
    const r = esEmpleado ? guardar(form, editando) : guardar(form, editando, archivos);
    if (!r.ok) { setErrores(r.errores); setAviso(''); return; }
    setErrores({});
    setAviso(editando ? 'Cambios guardados.' : `${textos.singular[0].toUpperCase()}${textos.singular.slice(1)} registrado.`);
    setForm(VACIO);
    setArchivos([]);
    setEditando(null);
  };

  const editar = (fila) => {
    setEditando(fila[idKey]);
    setForm({ ...VACIO, ...fila, id_rol: fila.id_rol ?? '' });
    setErrores({});
    setAviso('');
  };
  const cancelar = () => { setEditando(null); setForm(VACIO); setArchivos([]); setErrores({}); };

  const q = normalizar(busqueda);
  const filas = datos[tipo].filter((p) => !q || normalizar(`${p.nombre} ${p.apellido} ${p.email}`).includes(q));
  const nombreRol = (id) => datos.roles.find((r) => r.id_rol === id)?.nombre_rol ?? '—';

  const columnas = [
    {
      clave: 'nombre', titulo: 'Nombre',
      render: (p) => (esEmpleado ? `${p.nombre} ${p.apellido}` : <Link to={`/candidatos/${p.id_candidato}`}>{p.nombre} {p.apellido}</Link>),
    },
    { clave: 'email', titulo: 'Email' },
    { clave: 'telefono', titulo: 'Teléfono', render: (p) => p.telefono || '—' },
    ...(esEmpleado ? [{ clave: 'rol', titulo: 'Rol', render: (p) => nombreRol(p.id_rol) }] : [
      { clave: 'docs', titulo: 'Documentos', render: (p) => (datos.documentos ?? []).filter((d) => d.id_candidato === p.id_candidato).length },
      { clave: 'origen', titulo: 'Origen', render: (p) => p.origen || '—' },
    ]),
    {
      clave: 'acciones', titulo: 'Acciones',
      render: (p) => (
        <button type="button" className="btn btn-outline-success btn-sm" aria-label={`Editar ${p.nombre} ${p.apellido}`} onClick={() => editar(p)}>Editar</button>
      ),
    },
  ];

  return (
    <>
      <PageHeader titulo={textos.titulo} descripcion={textos.desc} />
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h2 className="h5">{editando ? `Editar ${textos.singular}` : `Nuevo ${textos.singular}`}</h2>
            <form onSubmit={enviar} noValidate>
              <CamposPersona valores={form} onCambio={(c, v) => setForm((f) => ({ ...f, [c]: v }))} errores={errores} />
              {esEmpleado && (
                <FormField id="id_rol" label="Rol" as="select" value={form.id_rol} onChange={cambiar('id_rol')} error={errores.id_rol}>
                  <option value="">Selecciona un rol…</option>
                  {datos.roles.map((r) => <option key={r.id_rol} value={r.id_rol}>{r.nombre_rol}</option>)}
                </FormField>
              )}
              {!esEmpleado && !editando && (
                <SubirArchivos id="archivos" etiqueta="Documentos del candidato (currículum, certificados…)" categorias={CATEGORIAS_CANDIDATO} archivos={archivos} onChange={setArchivos} error={errores.archivos} />
              )}
              <Mensaje>{aviso}</Mensaje>
              <button type="submit" className="btn btn-success me-2">{editando ? 'Guardar cambios' : 'Registrar'}</button>
              {editando && <button type="button" className="btn btn-outline-secondary" onClick={cancelar}>Cancelar</button>}
            </form>
          </div></div>
        </div>
        <div className="col-lg-8">
          <div className="card"><div className="card-body">
            <SearchBar valor={busqueda} onChange={setBusqueda} etiqueta={`Buscar ${textos.titulo.toLowerCase()}`} placeholder="Buscar por nombre, apellido o email…" />
            <DataTable claveFila={idKey} filas={filas} columnas={columnas} vacio="No se encontraron resultados." />
          </div></div>
        </div>
      </div>
    </>
  );
}
