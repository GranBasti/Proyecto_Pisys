import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataProvider, useData } from './DataContext.jsx';
import { renderApp } from '../test/utils.jsx';

function Consumidor() {
  const { datos, guardarCatalogo, reiniciarDatos } = useData();
  return (
    <div>
      <ul>{datos.roles.map((r) => <li key={r.id_rol}>{r.nombre_rol}</li>)}</ul>
      <button onClick={() => guardarCatalogo('roles', 'Auditor')}>agregar</button>
      <button onClick={reiniciarDatos}>reiniciar</button>
    </div>
  );
}

describe('DataProvider', () => {
  it('useData fuera del proveedor lanza un error claro', () => {
    const espia = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Consumidor />)).toThrow('useData debe usarse dentro de <DataProvider>');
    espia.mockRestore();
  });

  it('guarda los cambios en localStorage y los recupera al volver a cargar', async () => {
    const user = userEvent.setup();
    const primera = render(<DataProvider><Consumidor /></DataProvider>);
    await user.click(screen.getByText('agregar'));
    expect(screen.getByText('Auditor')).toBeInTheDocument();
    expect(localStorage.getItem('pisys-datos-v2')).toContain('Auditor');
    primera.unmount();

    render(<DataProvider><Consumidor /></DataProvider>);
    expect(screen.getByText('Auditor')).toBeInTheDocument();
  });

  it('reiniciarDatos vuelve a los datos de demostración', async () => {
    const user = userEvent.setup();
    render(<DataProvider><Consumidor /></DataProvider>);
    await user.click(screen.getByText('agregar'));
    await user.click(screen.getByText('reiniciar'));
    expect(screen.queryByText('Auditor')).not.toBeInTheDocument();
    expect(screen.getByText('Administrador')).toBeInTheDocument();
  });

  it('con persist=false no escribe en localStorage', async () => {
    const user = userEvent.setup();
    render(<DataProvider persist={false}><Consumidor /></DataProvider>);
    await user.click(screen.getByText('agregar'));
    expect(localStorage.getItem('pisys-datos-v2')).toBeNull();
  });
});

describe('Sesión', () => {
  it('la sesión se recuerda al recargar la página', async () => {
    const user = userEvent.setup();
    const primera = renderApp({ ruta: '/login' });
    await user.click(screen.getByRole('button', { name: 'analista@pisys.test' }));
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument();
    primera.unmount();

    renderApp({ ruta: '/panel' }); // sin usuarioInicial: lee sessionStorage
    expect(screen.getByRole('heading', { name: 'Panel' })).toBeInTheDocument();
  });
});
