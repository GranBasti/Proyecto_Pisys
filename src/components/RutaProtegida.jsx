import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from './PageHeader.jsx';

// Protege rutas: exige sesión y, opcionalmente, un rol permitido.
export default function RutaProtegida({ roles = null }) {
  const { usuario } = useAuth();
  const location = useLocation();

  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (roles && !roles.includes(usuario.nombre_rol)) {
    return (
      <div role="alert">
        <PageHeader titulo="Acceso denegado" descripcion="Tu rol no tiene permiso para ver esta sección." />
      </div>
    );
  }
  return <Outlet />;
}
