import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';

export default function NotFoundPage() {
  return (
    <div className="p-4">
      <PageHeader titulo="404 · Página no encontrada" descripcion="La dirección que buscas no existe." />
      <Link to="/panel" className="btn btn-success">Ir al panel</Link>
    </div>
  );
}
