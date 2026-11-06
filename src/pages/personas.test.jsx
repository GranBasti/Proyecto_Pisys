import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ADMIN_ID, ANALISTA_ID, renderApp } from '../test/utils.jsx';

const filas = () => within(screen.getByRole('table')).getAllByRole('row');

describe('Candidatos (RF-07 a RF-10)', () => {
  const abrir = () => renderApp({ ruta: '/candidatos', usuarioInicial: ANALISTA_ID });

  it('lista los candidatos', () => {
    abrir();
    expect(filas()).toHaveLength(5); // encabezado + 4 candidatos
  });

  it('filtra por nombre, apellido o email (RF-08)', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Buscar candidatos'), 'valentina');
    expect(filas()).toHaveLength(2);
    expect(screen.getByText('Valentina Rojas')).toBeInTheDocument();
    expect(screen.queryByText('Matías Soto')).not.toBeInTheDocument();
  });

  it('busca por email y sin importar mayúsculas', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Buscar candidatos'), 'SOTO@');
    expect(screen.getByText('Matías Soto')).toBeInTheDocument();
  });

  it('avisa cuando la búsqueda no tiene resultados', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Buscar candidatos'), 'zzzz');
    expect(screen.getByRole('status')).toHaveTextContent('No se encontraron resultados.');
  });

  it('registra un candidato válido (RF-07)', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Nombre'), 'Diego');
    await user.type(screen.getByLabelText('Apellido'), 'Pérez');
    await user.type(screen.getByLabelText('Email'), 'diego.perez@correo.test');
    await user.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Candidato registrado.');
    expect(screen.getByText('Diego Pérez')).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveValue('');
  });

  it('muestra errores por campo si el formulario está vacío', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El apellido es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El email es obligatorio.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true');
  });

  it('rechaza un email con formato inválido', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Nombre'), 'Ana');
    await user.type(screen.getByLabelText('Apellido'), 'Díaz');
    await user.type(screen.getByLabelText('Email'), 'esto-no-es-email');
    await user.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(screen.getByText('El formato del email no es válido.')).toBeInTheDocument();
  });

  it('detecta un email duplicado y no crea el candidato (RF-10)', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Nombre'), 'Otra');
    await user.type(screen.getByLabelText('Apellido'), 'Persona');
    await user.type(screen.getByLabelText('Email'), 'VALENTINA.ROJAS@correo.test');
    await user.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(screen.getByText(/Ya existe un registro con ese email \(Valentina Rojas\)/)).toBeInTheDocument();
    expect(filas()).toHaveLength(5);
  });

  it('edita un candidato sin chocar con su propio email (RF-09)', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Editar Matías Soto' }));
    expect(screen.getByRole('heading', { name: 'Editar candidato' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Matías');
    const apellido = screen.getByLabelText('Apellido');
    await user.clear(apellido);
    await user.type(apellido, 'Pérez');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(screen.getByRole('status')).toHaveTextContent('Cambios guardados.');
    expect(screen.getByText('Matías Pérez')).toBeInTheDocument();
  });
});

describe('Empleados (RF-04, RF-05)', () => {
  const abrir = () => renderApp({ ruta: '/empleados', usuarioInicial: ADMIN_ID });

  it('lista los empleados con su rol', () => {
    abrir();
    const tabla = within(screen.getByRole('table'));
    expect(tabla.getByText('Andrea Vidal')).toBeInTheDocument();
    expect(tabla.getByText('Líder evaluador')).toBeInTheDocument();
  });

  it('exige seleccionar un rol', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Nombre'), 'Nuevo');
    await user.type(screen.getByLabelText('Apellido'), 'Empleado');
    await user.type(screen.getByLabelText('Email'), 'nuevo@pisys.test');
    await user.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(screen.getByText('Debes seleccionar un rol.')).toBeInTheDocument();
  });

  it('registra un empleado con rol', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Nombre'), 'Nuevo');
    await user.type(screen.getByLabelText('Apellido'), 'Empleado');
    await user.type(screen.getByLabelText('Email'), 'nuevo@pisys.test');
    await user.selectOptions(screen.getByLabelText('Rol'), 'Analista');
    await user.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Empleado registrado.');
    expect(within(screen.getByRole('table')).getByText('Nuevo Empleado')).toBeInTheDocument();
  });
});

describe('Candidatos con documentos adjuntos', () => {
  const cv = () => new File(['%PDF-1.4 demo'], 'cv_diego.pdf', { type: 'application/pdf' });

  it('el analista registra un candidato adjuntando su currículum', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/candidatos', usuarioInicial: ANALISTA_ID });
    await user.type(screen.getByLabelText('Nombre'), 'Diego');
    await user.type(screen.getByLabelText('Apellido'), 'Pérez');
    await user.type(screen.getByLabelText('Email'), 'diego.perez@correo.test');
    await user.upload(screen.getByLabelText('Archivo'), cv());
    expect(await screen.findByText('cv_diego.pdf')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Registrar' }));
    await user.click(screen.getByRole('link', { name: 'Diego Pérez' }));
    expect(screen.getByRole('link', { name: 'cv_diego.pdf' })).toBeInTheDocument();
    expect(screen.getByText('Ingreso interno', { exact: false })).toBeInTheDocument();
  });

  it('la ficha muestra los documentos y permite agregar y eliminar', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/candidatos/1', usuarioInicial: ANALISTA_ID });
    expect(screen.getByRole('heading', { name: 'Valentina Rojas' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CV_Valentina_Rojas.pdf' })).toBeInTheDocument();
    await user.upload(screen.getByLabelText('Archivo'), new File(['x'], 'titulo.pdf', { type: 'application/pdf' }));
    await screen.findByText('titulo.pdf');
    await user.click(screen.getByRole('button', { name: 'Guardar documentos' }));
    expect(screen.getByRole('link', { name: 'titulo.pdf' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Eliminar titulo.pdf' }));
    expect(screen.queryByRole('link', { name: 'titulo.pdf' })).not.toBeInTheDocument();
  });

  it('pide seleccionar un archivo antes de guardar documentos', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/candidatos/2', usuarioInicial: ANALISTA_ID });
    await user.click(screen.getByRole('button', { name: 'Guardar documentos' }));
    expect(screen.getByText('Selecciona al menos un archivo.')).toBeInTheDocument();
  });

  it('una ficha inexistente muestra un aviso', () => {
    renderApp({ ruta: '/candidatos/99', usuarioInicial: ANALISTA_ID });
    expect(screen.getByRole('heading', { name: 'Candidato no encontrado' })).toBeInTheDocument();
  });
});
