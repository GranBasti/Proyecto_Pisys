import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ANALISTA_ID, renderApp } from '../test/utils.jsx';

const abrir = () => renderApp({ ruta: '/evaluaciones', usuarioInicial: ANALISTA_ID });

describe('Evaluaciones (RF-20, RF-21)', () => {
  it('solo ofrece entrevistas que aún no tienen evaluación', () => {
    abrir();
    const opciones = within(screen.getByLabelText('Entrevista')).getAllByRole('option');
    expect(opciones).toHaveLength(2); // "Selecciona…" + la entrevista pendiente
    expect(opciones[1]).toHaveTextContent('Matías Soto');
  });

  it('registra una evaluación válida', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Entrevista'), '2');
    await user.type(screen.getByLabelText(/Calificación/), '90');
    await user.type(screen.getByLabelText('Comentarios'), 'Muy buena entrevista');
    await user.click(screen.getByRole('button', { name: 'Guardar evaluación' }));
    expect(screen.getByRole('status')).toHaveTextContent('Evaluación registrada.');
    // Ya no queda pendiente: 1:1 entre entrevista y evaluación
    expect(within(screen.getByLabelText('Entrevista')).getAllByRole('option')).toHaveLength(1);
  });

  it('rechaza una calificación fuera de 0 a 100', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Entrevista'), '2');
    await user.type(screen.getByLabelText(/Calificación/), '150');
    await user.click(screen.getByRole('button', { name: 'Guardar evaluación' }));
    expect(screen.getByText('La calificación debe estar entre 0 y 100.')).toBeInTheDocument();
  });

  it('exige entrevista y calificación', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Guardar evaluación' }));
    expect(screen.getByText('Debes seleccionar una entrevista.')).toBeInTheDocument();
    expect(screen.getByText('La calificación es obligatoria y debe ser un número.')).toBeInTheDocument();
  });

  it('el ranking muestra a los candidatos de un cargo ordenados por nota', async () => {
    const user = userEvent.setup();
    abrir();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Cargo ofertado'), 'Ejecutivo/a de Ventas Internacionales · Equipo Comercial y Exportaciones');
    const tabla = within(screen.getByRole('table'));
    expect(tabla.getByText('Valentina Rojas')).toBeInTheDocument();
    expect(tabla.getByText('86.5')).toBeInTheDocument();
  });

  it('el ranking se actualiza al registrar una nueva evaluación', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Entrevista'), '2');
    await user.type(screen.getByLabelText(/Calificación/), '95');
    await user.click(screen.getByRole('button', { name: 'Guardar evaluación' }));
    await user.selectOptions(screen.getByLabelText('Cargo ofertado'), 'Ejecutivo/a de Ventas Internacionales · Equipo Comercial y Exportaciones');
    const filas = within(screen.getByRole('table')).getAllByRole('row');
    expect(filas).toHaveLength(3);
    expect(filas[1]).toHaveTextContent('Matías Soto'); // 95 queda primero
    expect(filas[2]).toHaveTextContent('Valentina Rojas');
  });

  it('avisa si un cargo aún no tiene evaluaciones', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Cargo ofertado'), 'Analista de Logística y Exportaciones · Equipo Comercial y Exportaciones');
    expect(screen.getByRole('status')).toHaveTextContent('Aún no hay evaluaciones para este cargo.');
  });
});

describe('Documentos de evaluación', () => {
  it('permite adjuntar una prueba y verla en la evaluación registrada', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Entrevista'), '2');
    await user.type(screen.getByLabelText(/Calificación/), '88');
    await user.selectOptions(screen.getByLabelText('Tipo de documento'), 'Prueba técnica');
    await user.upload(screen.getByLabelText('Archivo'), new File(['x'], 'prueba_matias.pdf', { type: 'application/pdf' }));
    await screen.findByText('prueba_matias.pdf');
    await user.click(screen.getByRole('button', { name: 'Guardar evaluación' }));
    expect(screen.getByRole('link', { name: 'prueba_matias.pdf' })).toBeInTheDocument();
  });

  it('muestra los documentos de evaluaciones anteriores', () => {
    abrir();
    expect(screen.getByRole('link', { name: 'Test_psicologico_Valentina.pdf' })).toBeInTheDocument();
  });
});
