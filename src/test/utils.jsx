import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import { crearDatosIniciales } from '../data/seed.js';

// IDs de los empleados de prueba (ver data/seed.js)
export const ADMIN_ID = 1;
export const LIDER_ID = 2;
export const ANALISTA_ID = 3;

// Renderiza la app completa con datos de ejemplo, sin localStorage y con un usuario ya logueado (o no).
export function renderApp({ ruta = '/panel', usuarioInicial = null, datos = crearDatosIniciales() } = {}) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App initialData={datos} usuarioInicial={usuarioInicial} persist={false} />
    </MemoryRouter>,
  );
}
