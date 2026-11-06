import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { CLAVE_DEMO } from '../data/seed.js';
import Logo from '../components/Logo.jsx';
import FormField from '../components/FormField.jsx';
import Mensaje from '../components/Mensaje.jsx';

export default function LoginPage() {
  const { usuario, login } = useAuth();
  const { datos } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');

  if (usuario) return <Navigate to="/panel" replace />;

  const enviar = (e) => {
    e.preventDefault();
    const r = login(email, clave);
    if (!r.ok) { setError(r.error); return; }
    navigate(location.state?.desde ?? '/panel', { replace: true });
  };

  return (
    <div className="login-wrap">
      <div className="card login-card">
        <div className="card-body p-4">
          <h1 className="h3 page-title"><Logo subtitulo={false} /></h1>
          <p className="text-secondary">Sistema de Reclutamiento y Evaluación de Candidatos</p>
          <form onSubmit={enviar} noValidate>
            <FormField id="email" label="Correo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
            <FormField id="clave" label="Contraseña" type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" />
            <Mensaje tipo="danger">{error}</Mensaje>
            <button type="submit" className="btn btn-success w-100">Iniciar sesión</button>
          </form>
          <p className="small mt-3 mb-0"><Link to="/ofertas">¿Buscas trabajo? Ver ofertas laborales</Link></p>
          <hr />
          <p className="small text-secondary mb-2">
            Modo demostración (datos ficticios). Contraseña para todos: <code>{CLAVE_DEMO}</code>
          </p>
          <ul className="list-unstyled small mb-0">
            {datos.empleados.map((e) => (
              <li key={e.id_empleado}>
                <button type="button" className="btn btn-link btn-sm p-0" onClick={() => { setEmail(e.email); setClave(CLAVE_DEMO); }}>
                  {e.email}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
