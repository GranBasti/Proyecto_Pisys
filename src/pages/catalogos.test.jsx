import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ADMIN_ID, renderApp } from '../test/utils.jsx';

const tabla = () => within(screen.getByRole('table'));

describe('Catálogo de roles (RF-01)', () => {
  const abrir = () => renderApp({ ruta: '/catalogos/roles', usuarioInicial: ADMIN_ID });

  it('lista los roles existentes', () => {
    abrir();
    expect(screen.getByRole('heading', { name: 'Roles' })).toBeInTheDocument();
    ['Administrador', 'Líder evaluador', 'Analista'].forEach((r) => expect(tabla().getByText(r)).toBeInTheDocument());
  });

  it('crea un rol nuevo', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Nombre del rol'), 'Auditor');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Registro creado.');
    expect(tabla().getByText('Auditor')).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre del rol')).toHaveValue('');
  });

  it('exige el nombre', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('El nombre es obligatorio.');
  });

  it('no permite nombres repetidos', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Nombre del rol'), 'analista');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Ya existe un registro con ese nombre.');
  });

  it('no deja eliminar un rol que tiene empleados', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Eliminar Analista' }));
    expect(screen.getByRole('alert')).toHaveTextContent('No se puede eliminar: hay empleados asociados a este rol.');
    expect(tabla().getByText('Analista')).toBeInTheDocument();
  });

  it('elimina un rol sin uso', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Nombre del rol'), 'Temporal');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    await user.click(screen.getByRole('button', { name: 'Eliminar Temporal' }));
    expect(tabla().queryByText('Temporal')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Registro eliminado.');
  });

  it('edita un rol existente', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Editar Analista' }));
    expect(screen.getByRole('heading', { name: 'Editar rol' })).toBeInTheDocument();
    const campo = screen.getByLabelText('Nombre del rol');
    expect(campo).toHaveValue('Analista');
    await user.clear(campo);
    await user.type(campo, 'Analista senior');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(tabla().getByText('Analista senior')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Registro actualizado.');
  });

  it('cancelar la edición limpia el formulario', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Editar Analista' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByLabelText('Nombre del rol')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Agregar' })).toBeInTheDocument();
  });
});

describe('Catálogos de estados y cargos (RF-02, RF-03)', () => {
  it('no permite eliminar un estado usado en el historial', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/catalogos/estados', usuarioInicial: ADMIN_ID });
    await user.click(screen.getByRole('button', { name: 'Eliminar Postulado' }));
    expect(screen.getByRole('alert')).toHaveTextContent('hay postulaciones con este estado');
  });

  it('permite eliminar un estado que nadie ha usado', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/catalogos/estados', usuarioInicial: ADMIN_ID });
    await user.click(screen.getByRole('button', { name: 'Eliminar Rechazado' }));
    expect(tabla().queryByText('Rechazado')).not.toBeInTheDocument();
  });

  it('no permite eliminar un cargo ofertado en una solicitud', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/catalogos/cargos', usuarioInicial: ADMIN_ID });
    await user.click(screen.getByRole('button', { name: 'Eliminar Supervisor/a de Calidad' }));
    expect(screen.getByRole('alert')).toHaveTextContent('el cargo está ofertado en una solicitud');
  });

  it('crea un cargo nuevo', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/catalogos/cargos', usuarioInicial: ADMIN_ID });
    await user.type(screen.getByLabelText('Nombre del cargo'), 'DevOps');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(tabla().getByText('DevOps')).toBeInTheDocument();
  });
});
