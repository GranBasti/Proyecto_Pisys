import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { hoy } from '../data/seed.js';
import { ADMIN } from '../data/menu.js';
import { conteoPorEstado, formatearFecha, proximasEntrevistas } from '../services/selectores.js';
import DataTable from '../components/DataTable.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function DashboardPage() {
  const { usuario } = useAuth();
  const { datos, reiniciarDatos } = useData();
  const proximas = proximasEntrevistas(datos, hoy());
  const conteo = conteoPorEstado(datos);

  return (
    <>
      <PageHeader titulo="Panel" descripcion={`Bienvenido/a, ${usuario.nombre}. Resumen del proceso de reclutamiento.`}>
        {usuario.nombre_rol === ADMIN && (
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={reiniciarDatos}>
            Restablecer datos de demostración
          </button>
        )}
      </PageHeader>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3"><StatCard titulo="Candidatos" valor={datos.candidatos.length} /></div>
        <div className="col-6 col-lg-3"><StatCard titulo="Ofertas publicadas" valor={datos.solicitudes.filter((s) => s.publicada).length} /></div>
        <div className="col-6 col-lg-3"><StatCard titulo="Postulaciones" valor={datos.postulaciones.length} /></div>
        <div className="col-6 col-lg-3"><StatCard titulo="Entrevistas próximas" valor={proximas.length} /></div>
      </div>

      <div className="row g-3">
        <div className="col-lg-5">
          <div className="card h-100">
            <div className="card-body">
              <h2 className="h5">Postulaciones por estado</h2>
              <ul className="list-group list-group-flush">
                {conteo.map(({ estado, total }) => (
                  <li key={estado.id_estado} className="list-group-item d-flex justify-content-between align-items-center bg-transparent">
                    <StatusBadge nombre={estado.nombre_estado} />
                    <span className="fw-bold">{total}</span>
                  </li>
                ))}
              </ul>
              <Link to="/postulaciones" className="btn btn-link px-0 mt-2">Ver postulaciones</Link>
            </div>
          </div>
        </div>
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-body">
              <h2 className="h5">Próximas entrevistas</h2>
              <DataTable
                claveFila="id_entrevista"
                filas={proximas}
                vacio="No hay entrevistas programadas."
                columnas={[
                  { clave: 'fecha', titulo: 'Fecha', render: (f) => formatearFecha(f.fecha_entrevista) },
                  { clave: 'candidato', titulo: 'Candidato' },
                  { clave: 'entrevistador', titulo: 'Entrevistador' },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
