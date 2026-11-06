import { describe, it, expect } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { crearDatosIniciales, sumarDias } from '../data/seed.js';
import { ADMIN_ID, ANALISTA_ID, renderApp } from '../test/utils.jsx';

const filas = () => within(screen.getByRole('table')).getAllByRole('row');

// Datos de prueba con una entrevista de otro empleado (Javier, id 2)
const datosConEntrevistaAjena = () => {
  const d = crearDatosIniciales();
  d.entrevistas.push({ id_entrevista: 3, id_empleado: 2, id_postulacion: 3, fecha_entrevista: sumarDias(4) });
  return d;
};

describe('Entrevistas (RF-18, RF-19)', () => {
  it('el analista solo ve su propia agenda', () => {
    renderApp({ ruta: '/entrevistas', usuarioInicial: ANALISTA_ID, datos: datosConEntrevistaAjena() });
    expect(filas()).toHaveLength(3); // encabezado + sus 2 entrevistas
    expect(screen.getByText('Tu agenda de entrevistas.')).toBeInTheDocument();
  });

  it('el administrador ve la agenda completa', () => {
    renderApp({ ruta: '/entrevistas', usuarioInicial: ADMIN_ID, datos: datosConEntrevistaAjena() });
    expect(filas()).toHaveLength(4);
  });

  it('indica si la evaluación está registrada o pendiente', () => {
    renderApp({ ruta: '/entrevistas', usuarioInicial: ANALISTA_ID });
    const tabla = within(screen.getByRole('table'));
    expect(tabla.getByText('Registrada')).toBeInTheDocument();
    expect(tabla.getByText('Pendiente')).toBeInTheDocument();
  });

  it('programa una entrevista válida', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/entrevistas', usuarioInicial: ANALISTA_ID });
    await user.selectOptions(screen.getByLabelText('Postulación'), '3');
    await user.selectOptions(screen.getByLabelText('Entrevistador'), '3');
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: sumarDias(6) } });
    await user.click(screen.getByRole('button', { name: 'Programar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Entrevista programada.');
    expect(filas()).toHaveLength(4);
  });

  it('rechaza fechas pasadas', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/entrevistas', usuarioInicial: ANALISTA_ID });
    await user.selectOptions(screen.getByLabelText('Postulación'), '3');
    await user.selectOptions(screen.getByLabelText('Entrevistador'), '3');
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: sumarDias(-2) } });
    await user.click(screen.getByRole('button', { name: 'Programar' }));
    expect(screen.getByText('La fecha no puede ser anterior a hoy.')).toBeInTheDocument();
  });

  it('avisa si el entrevistador ya tiene una entrevista ese día', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/entrevistas', usuarioInicial: ANALISTA_ID });
    await user.selectOptions(screen.getByLabelText('Postulación'), '3');
    await user.selectOptions(screen.getByLabelText('Entrevistador'), '3');
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: sumarDias(2) } });
    await user.click(screen.getByRole('button', { name: 'Programar' }));
    expect(screen.getByText('El entrevistador ya tiene una entrevista ese día.')).toBeInTheDocument();
  });

  it('exige completar todos los campos', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/entrevistas', usuarioInicial: ANALISTA_ID });
    await user.click(screen.getByRole('button', { name: 'Programar' }));
    expect(screen.getByText('Debes seleccionar una postulación.')).toBeInTheDocument();
    expect(screen.getByText('Debes seleccionar un entrevistador.')).toBeInTheDocument();
    expect(screen.getByText('La fecha es obligatoria.')).toBeInTheDocument();
  });
});
