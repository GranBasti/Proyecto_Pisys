import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ANALISTA_ID, LIDER_ID, renderApp } from '../test/utils.jsx';

const filas = () => within(screen.getByRole('table')).getAllByRole('row');

describe('Solicitudes de cargos (RF-11, RF-12, RF-13)', () => {
  const abrir = () => renderApp({ ruta: '/solicitudes', usuarioInicial: LIDER_ID });
  const tarjeta = (n) => within(screen.getAllByTestId('solicitud')[n]);
  const cargos = (n) => tarjeta(n).queryAllByTestId('cargo');

  it('lista las solicitudes con su evaluador, estado de publicación y cargos', () => {
    abrir();
    expect(screen.getAllByTestId('solicitud')).toHaveLength(3);
    expect(tarjeta(0).getByText(/Javier Mora/)).toBeInTheDocument();
    expect(tarjeta(0).getByText('Publicada')).toBeInTheDocument();
    expect(tarjeta(2).getByText('Borrador')).toBeInTheDocument();
    expect(cargos(0)).toHaveLength(2);
  });

  it('muestra los requisitos de cada cargo', () => {
    abrir();
    expect(tarjeta(0).getByText('Inglés intermedio-avanzado')).toBeInTheDocument();
  });

  it('crea una solicitud nueva como borrador', async () => {
    const user = userEvent.setup();
    abrir();
    await user.type(screen.getByLabelText('Título'), 'Equipo de Bodega');
    await user.selectOptions(screen.getByLabelText('Evaluador'), '2');
    await user.type(screen.getByLabelText('Observación interna (opcional)'), 'Nuevo proceso');
    await user.click(screen.getByRole('button', { name: 'Crear solicitud' }));
    expect(screen.getByRole('status')).toHaveTextContent('Solicitud creada');
    expect(screen.getAllByTestId('solicitud')).toHaveLength(4);
    expect(tarjeta(3).getByText('Borrador')).toBeInTheDocument();
  });

  it('exige título y evaluador', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Crear solicitud' }));
    expect(screen.getByText('El título de la solicitud es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Debes asignar un evaluador.')).toBeInTheDocument();
  });

  it('agrega un cargo con sus requisitos', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(tarjeta(2).getByLabelText('Cargo'), 'Jefe/a de Planta de Proceso');
    await user.type(tarjeta(2).getByLabelText('Requisitos'), 'Ingeniería en Alimentos{enter}5 años de experiencia');
    await user.click(screen.getByRole('button', { name: 'Agregar cargo a la solicitud 3' }));
    expect(cargos(2)).toHaveLength(1);
    expect(tarjeta(2).getByText('5 años de experiencia')).toBeInTheDocument();
  });

  it('exige al menos un requisito', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(tarjeta(2).getByLabelText('Cargo'), 'Jefe/a de Planta de Proceso');
    await user.click(screen.getByRole('button', { name: 'Agregar cargo a la solicitud 3' }));
    expect(screen.getByText('Debes indicar al menos un requisito (uno por línea).')).toBeInTheDocument();
    expect(cargos(2)).toHaveLength(0);
  });

  it('no repite un cargo en la misma solicitud', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(tarjeta(0).getByLabelText('Cargo'), 'Ejecutivo/a de Ventas Internacionales');
    await user.type(tarjeta(0).getByLabelText('Requisitos'), 'Algo');
    await user.click(screen.getByRole('button', { name: 'Agregar cargo a la solicitud 1' }));
    expect(screen.getByText('Ese cargo ya fue agregado a la solicitud.')).toBeInTheDocument();
  });

  it('no deja quitar un cargo con postulaciones, pero sí uno sin ellas', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Quitar Ejecutivo/a de Ventas Internacionales de la solicitud 1' }));
    expect(screen.getByText(/ya existen postulaciones/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quitar Analista de Logística y Exportaciones de la solicitud 1' }));
    expect(cargos(0)).toHaveLength(1);
  });

  it('no permite publicar una solicitud sin cargos', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud 3' }));
    expect(screen.getByText('Agrega al menos un cargo antes de publicar la solicitud.')).toBeInTheDocument();
    expect(tarjeta(2).getByText('Borrador')).toBeInTheDocument();
  });

  it('publica una solicitud que ya tiene cargos con requisitos y luego la despublica', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(tarjeta(2).getByLabelText('Cargo'), 'Jefe/a de Planta de Proceso');
    await user.type(tarjeta(2).getByLabelText('Requisitos'), 'Ingeniería en Alimentos');
    await user.click(screen.getByRole('button', { name: 'Agregar cargo a la solicitud 3' }));
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud 3' }));
    expect(tarjeta(2).getByText('Publicada')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Despublicar solicitud 3' }));
    expect(tarjeta(2).getByText('Borrador')).toBeInTheDocument();
  });
});

describe('Postulaciones (RF-14, RF-17)', () => {
  const abrir = () => renderApp({ ruta: '/postulaciones', usuarioInicial: ANALISTA_ID });

  it('lista las postulaciones con su estado actual', () => {
    abrir();
    expect(filas()).toHaveLength(4);
    expect(within(screen.getByRole('table')).getByText('En Revisión')).toBeInTheDocument();
  });

  it('filtra por estado', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Filtrar por estado'), 'En Revisión');
    expect(filas()).toHaveLength(2);
    expect(within(screen.getByRole('table')).getByText('Valentina Rojas')).toBeInTheDocument();
  });

  it('avisa si ninguna postulación tiene el estado elegido', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Filtrar por estado'), 'Aprobado');
    expect(screen.getByRole('status')).toHaveTextContent('No hay postulaciones para mostrar.');
  });

  it('postula a un candidato con estado inicial "Postulado"', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Candidato'), 'Felipe Araya');
    await user.selectOptions(screen.getByLabelText('Cargo ofertado'), 'Analista de Logística y Exportaciones · Equipo Comercial y Exportaciones');
    await user.click(screen.getByRole('button', { name: 'Postular' }));
    expect(screen.getByRole('status')).toHaveTextContent('estado inicial "Postulado"');
    expect(filas()).toHaveLength(5);
    expect(within(screen.getByRole('table')).getByText('Felipe Araya')).toBeInTheDocument();
  });

  it('no permite postular dos veces al mismo cargo', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Candidato'), 'Valentina Rojas');
    await user.selectOptions(screen.getByLabelText('Cargo ofertado'), 'Ejecutivo/a de Ventas Internacionales · Equipo Comercial y Exportaciones');
    await user.click(screen.getByRole('button', { name: 'Postular' }));
    expect(screen.getByText('El candidato ya está postulado a este cargo.')).toBeInTheDocument();
    expect(filas()).toHaveLength(4);
  });

  it('exige elegir candidato y cargo', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Postular' }));
    expect(screen.getByText('Debes seleccionar un candidato.')).toBeInTheDocument();
    expect(screen.getByText('Debes seleccionar un cargo ofertado.')).toBeInTheDocument();
  });

  it('el enlace "Ver detalle" abre la postulación', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('link', { name: 'Ver detalle de Valentina Rojas' }));
    expect(screen.getByRole('heading', { name: 'Postulación #1' })).toBeInTheDocument();
  });
});

describe('Detalle de postulación (RF-15, RF-16)', () => {
  const abrir = (id = 1) => renderApp({ ruta: `/postulaciones/${id}`, usuarioInicial: ANALISTA_ID });
  const eventos = () => within(screen.getByRole('list', { name: 'Historial de estados' })).getAllByRole('listitem');

  it('muestra la línea de tiempo en orden', () => {
    abrir();
    expect(eventos().map((li) => li.textContent.split(/\d/)[0].trim())).toEqual(['Postulado', 'En Revisión']);
  });

  it('cambiar el estado agrega un registro al historial', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Nuevo estado'), 'Aprobado');
    await user.click(screen.getByRole('button', { name: 'Cambiar estado' }));
    expect(screen.getByRole('status')).toHaveTextContent('Estado actualizado.');
    expect(eventos()).toHaveLength(3);
    expect(eventos()[2]).toHaveTextContent('Aprobado');
  });

  it('no permite cambiar al estado en el que ya está', async () => {
    const user = userEvent.setup();
    abrir();
    await user.selectOptions(screen.getByLabelText('Nuevo estado'), 'En Revisión');
    await user.click(screen.getByRole('button', { name: 'Cambiar estado' }));
    expect(screen.getByText('La postulación ya se encuentra en ese estado.')).toBeInTheDocument();
    expect(eventos()).toHaveLength(2);
  });

  it('exige elegir un estado', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Cambiar estado' }));
    expect(screen.getByText('Debes seleccionar un estado.')).toBeInTheDocument();
  });

  it('muestra todos los datos del postulante y sus documentos', () => {
    abrir();
    expect(screen.getByRole('link', { name: 'Valentina Rojas' })).toBeInTheDocument();
    expect(screen.getByText('valentina.rojas@correo.test')).toBeInTheDocument();
    expect(screen.getByText('+56911111111')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CV_Valentina_Rojas.pdf' })).toBeInTheDocument();
  });

  it('muestra las evaluaciones con sus documentos adjuntos', () => {
    abrir();
    const ev = within(screen.getByTestId('evaluacion'));
    expect(ev.getByText('86.5')).toBeInTheDocument();
    expect(ev.getByRole('link', { name: 'Test_psicologico_Valentina.pdf' })).toBeInTheDocument();
  });

  it('si la postulación no existe muestra un aviso', () => {
    abrir(99);
    expect(screen.getByRole('heading', { name: 'Postulación no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a postulaciones' })).toBeInTheDocument();
  });
});
