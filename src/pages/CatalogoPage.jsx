import { useState } from 'react';
import { CATALOGOS } from '../services/catalogos.js';
import { useData } from '../context/DataContext.jsx';
import DataTable from '../components/DataTable.jsx';
import FormField from '../components/FormField.jsx';
import Mensaje from '../components/Mensaje.jsx';
import PageHeader from '../components/PageHeader.jsx';

// Página genérica de CRUD para Roles, Estados y Cargos (RF-01, RF-02, RF-03)
export default function CatalogoPage({ tipo }) {
  const cfg = CATALOGOS[tipo];
  const { datos, guardarCatalogo, eliminarCatalogo } = useData();
  const [valor, setValor] = useState('');
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const enviar = (e) => {
    e.preventDefault();
    const r = guardarCatalogo(tipo, valor, editando);
    if (!r.ok) { setError(r.error); setAviso(''); return; }
    setAviso(editando ? 'Registro actualizado.' : 'Registro creado.');
    setError('');
    setValor('');
    setEditando(null);
  };

  const editar = (fila) => { setEditando(fila[cfg.idKey]); setValor(fila[cfg.campo]); setError(''); setAviso(''); };
  const cancelar = () => { setEditando(null); setValor(''); setError(''); };
  const eliminar = (fila) => {
    const r = eliminarCatalogo(tipo, fila[cfg.idKey]);
    if (!r.ok) { setError(r.error); setAviso(''); return; }
    setError('');
    setAviso('Registro eliminado.');
  };

  return (
    <>
      <PageHeader titulo={cfg.plural} descripcion={`Administra el catálogo de ${cfg.plural.toLowerCase()}.`} />
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h2 className="h5">{editando ? `Editar ${cfg.singular}` : `Nuevo ${cfg.singular}`}</h2>
            <form onSubmit={enviar} noValidate>
              <FormField id="nombre" label={`Nombre del ${cfg.singular}`} value={valor} onChange={(e) => setValor(e.target.value)} />
              <Mensaje tipo="danger">{error}</Mensaje>
              <Mensaje>{aviso}</Mensaje>
              <button type="submit" className="btn btn-success me-2">{editando ? 'Guardar cambios' : 'Agregar'}</button>
              {editando && <button type="button" className="btn btn-outline-secondary" onClick={cancelar}>Cancelar</button>}
            </form>
          </div></div>
        </div>
        <div className="col-lg-8">
          <div className="card"><div className="card-body">
            <DataTable
              claveFila={cfg.idKey}
              filas={datos[cfg.coleccion]}
              columnas={[
                { clave: cfg.idKey, titulo: 'ID' },
                { clave: cfg.campo, titulo: 'Nombre' },
                {
                  clave: 'acciones', titulo: 'Acciones',
                  render: (f) => (
                    <div className="d-flex gap-2">
                      <button type="button" className="btn btn-outline-success btn-sm" aria-label={`Editar ${f[cfg.campo]}`} onClick={() => editar(f)}>Editar</button>
                      <button type="button" className="btn btn-outline-danger btn-sm" aria-label={`Eliminar ${f[cfg.campo]}`} onClick={() => eliminar(f)}>Eliminar</button>
                    </div>
                  ),
                },
              ]}
            />
          </div></div>
        </div>
      </div>
    </>
  );
}
