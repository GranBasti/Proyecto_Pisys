import { Link, NavLink, Outlet } from 'react-router-dom';
import Logo from './Logo.jsx';

// Layout del sitio público (ofertas laborales). No requiere sesión.
export default function PublicLayout() {
  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="container d-flex flex-wrap align-items-center gap-3 py-3">
          <Link to="/ofertas" className="text-decoration-none text-reset" aria-label="PISYS, inicio de ofertas"><Logo /></Link>
          <nav className="ms-auto d-flex gap-3 align-items-center" aria-label="Sitio público">
            <NavLink to="/ofertas" className="public-link">Ofertas laborales</NavLink>
            <Link to="/login" className="btn btn-outline-light btn-sm">Acceso equipo</Link>
          </nav>
        </div>
      </header>
      <main className="container py-4 public-main">
        <Outlet />
      </main>
      <footer className="public-footer">
        <div className="container py-3 small">PISYS · Comercialización de salmón · Proyecto académico (datos ficticios)</div>
      </footer>
    </div>
  );
}
