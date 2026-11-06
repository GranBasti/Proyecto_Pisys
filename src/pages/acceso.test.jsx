import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ADMIN_ID, ANALISTA_ID, renderApp } from '../test/utils.jsx';

describe('Inicio de sesión (RF-06)', () => {
  it('sin sesión, las rutas protegidas llevan al login', () => {
    renderApp({ ruta: '/candidatos' });
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('exige correo y contraseña', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/login' });
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Ingresa tu correo y tu contraseña.');
  });

  it('con credenciales incorrectas muestra un mensaje genérico', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/login' });
    await user.type(screen.getByLabelText('Correo'), 'admin@pisys.test');
    await user.type(screen.getByLabelText('Contraseña'), 'incorrecta');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.');
  });

  it('con credenciales correctas entra al panel', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/login' });
    await user.type(screen.getByLabelText('Correo'), 'admin@pisys.test');
    await user.type(screen.getByLabelText('Contraseña'), 'pisys123');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument();
  });

  it('los usuarios de demostración rellenan el formulario', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/login' });
    await user.click(screen.getByRole('button', { name: 'lider@pisys.test' }));
    expect(screen.getByLabelText('Correo')).toHaveValue('lider@pisys.test');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('pisys123');
  });

  it('un usuario con sesión no ve el login', () => {
    renderApp({ ruta: '/login', usuarioInicial: ANALISTA_ID });
    expect(screen.getByRole('heading', { name: 'Panel' })).toBeInTheDocument();
  });
});

describe('Layout y permisos por rol', () => {
  const menu = () => within(screen.getByRole('navigation', { name: 'Menú principal' }));

  it('el analista no ve las opciones de administración', () => {
    renderApp({ usuarioInicial: ANALISTA_ID });
    expect(menu().getByRole('link', { name: 'Candidatos' })).toBeInTheDocument();
    expect(menu().queryByRole('link', { name: 'Roles' })).not.toBeInTheDocument();
    expect(menu().queryByRole('link', { name: 'Empleados' })).not.toBeInTheDocument();
  });

  it('el administrador ve todas las opciones', () => {
    renderApp({ usuarioInicial: ADMIN_ID });
    ['Roles', 'Estados', 'Cargos', 'Empleados', 'Evaluaciones'].forEach((n) => {
      expect(menu().getByRole('link', { name: n })).toBeInTheDocument();
    });
  });

  it('el analista recibe "Acceso denegado" si entra por URL a una ruta de admin', () => {
    renderApp({ ruta: '/catalogos/roles', usuarioInicial: ANALISTA_ID });
    expect(screen.getByRole('heading', { name: 'Acceso denegado' })).toBeInTheDocument();
  });

  it('muestra el nombre y rol del usuario en la barra superior', () => {
    renderApp({ usuarioInicial: ANALISTA_ID });
    expect(screen.getByText(/Paula Reyes/)).toBeInTheDocument();
  });

  it('el botón de menú abre y cierra el panel lateral (móvil)', async () => {
    const user = userEvent.setup();
    renderApp({ usuarioInicial: ADMIN_ID });
    const boton = screen.getByRole('button', { name: 'Abrir o cerrar menú' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    await user.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('menu-lateral')).toHaveClass('abierto');
    await user.click(menu().getByRole('link', { name: 'Candidatos' }));
    expect(document.getElementById('menu-lateral')).not.toHaveClass('abierto');
  });

  it('navegar con el menú cambia de página', async () => {
    const user = userEvent.setup();
    renderApp({ usuarioInicial: ANALISTA_ID });
    await user.click(menu().getByRole('link', { name: 'Postulaciones' }));
    expect(screen.getByRole('heading', { name: 'Postulaciones' })).toBeInTheDocument();
  });

  it('cerrar sesión vuelve al login', async () => {
    const user = userEvent.setup();
    renderApp({ usuarioInicial: ANALISTA_ID });
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('una ruta inexistente muestra la página 404', () => {
    renderApp({ ruta: '/no-existe', usuarioInicial: ANALISTA_ID });
    expect(screen.getByRole('heading', { name: /404/ })).toBeInTheDocument();
  });

  it('la raíz redirige al panel', () => {
    renderApp({ ruta: '/', usuarioInicial: ANALISTA_ID });
    expect(screen.getByRole('heading', { name: 'Panel' })).toBeInTheDocument();
  });
});

describe('Panel', () => {
  it('muestra los totales y las postulaciones por estado', () => {
    renderApp({ usuarioInicial: ANALISTA_ID });
    expect(screen.getAllByTestId('stat-valor').map((n) => n.textContent)).toEqual(['4', '2', '3', '1']);
    const lista = screen.getByRole('heading', { name: 'Postulaciones por estado' }).closest('.card-body');
    expect(within(lista).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Postulado2', 'En Revisión1', 'Rechazado0', 'Aprobado0',
    ]);
  });

  it('solo el administrador ve el botón para restablecer datos', () => {
    const { unmount } = renderApp({ usuarioInicial: ANALISTA_ID });
    expect(screen.queryByRole('button', { name: /Restablecer/ })).not.toBeInTheDocument();
    unmount();
    renderApp({ usuarioInicial: ADMIN_ID });
    expect(screen.getByRole('button', { name: /Restablecer/ })).toBeInTheDocument();
  });
});
