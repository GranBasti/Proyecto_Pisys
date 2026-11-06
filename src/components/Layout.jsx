import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from './Logo.jsx';
import Sidebar from './Sidebar.jsx';

// Layout principal: barra superior + menú lateral + contenido (<Outlet />).
// En pantallas pequeñas el menú se oculta y se abre con el botón de la barra superior.
export default function Layout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const [menuAbierto, setMenuAbierto] = useState(false);

  const salir = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <button
          type="button"
          className="btn btn-outline-light btn-sm d-lg-none"
          aria-label="Abrir o cerrar menú"
          aria-expanded={menuAbierto}
          aria-controls="menu-lateral"
          onClick={() => setMenuAbierto((v) => !v)}
        >
          ☰ Menú
        </button>
        <span className="brand"><Logo /></span>
        <div className="ms-auto d-flex align-items-center gap-3">
          <span className="small d-none d-sm-inline">
            {usuario.nombre} {usuario.apellido} · <strong>{usuario.nombre_rol}</strong>
          </span>
          <button type="button" className="btn btn-outline-light btn-sm" onClick={salir}>Cerrar sesión</button>
        </div>
      </header>
      <div className="app-body">
        <Sidebar rol={usuario.nombre_rol} abierto={menuAbierto} onNavegar={() => setMenuAbierto(false)} />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
