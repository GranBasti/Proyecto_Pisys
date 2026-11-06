import { NavLink } from 'react-router-dom';
import { menuParaRol } from '../data/menu.js';

export default function Sidebar({ rol, abierto, onNavegar }) {
  const items = menuParaRol(rol);
  const grupos = [...new Set(items.map((i) => i.grupo))];
  return (
    <aside className={`app-sidebar ${abierto ? 'abierto' : ''}`} id="menu-lateral">
      <nav aria-label="Menú principal">
        {grupos.map((grupo) => (
          <div key={grupo} className="mb-3">
            <div className="sidebar-grupo">{grupo}</div>
            <ul className="nav flex-column">
              {items.filter((i) => i.grupo === grupo).map((i) => (
                <li key={i.ruta} className="nav-item">
                  <NavLink to={i.ruta} className="nav-link" onClick={onNavegar}>{i.etiqueta}</NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
