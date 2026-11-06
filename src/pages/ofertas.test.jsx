import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { crearDatosIniciales, sumarDias } from '../data/seed.js';
import { renderApp } from '../test/utils.jsx';

const cv = (nombre = 'mi_cv.pdf') => new File(['%PDF-1.4 demo'], nombre, { type: 'application/pdf' });
const subir = (user, archivo, opciones) => user.upload(screen.getByLabelText('Archivo'), archivo);

describe('Sitio público de ofertas', () => {
  it('es accesible sin iniciar sesión y lista las ofertas publicadas', () => {
    renderApp({ ruta: '/ofertas' });
    expect(screen.getByRole('heading', { name: 'Trabaja con nosotros' })).toBeInTheDocument();
    expect(screen.getAllByTestId('oferta')).toHaveLength(3);
  });

  it('no muestra solicitudes en borrador ni vencidas', () => {
    const datos = crearDatosIniciales();
    datos.solicitudes[1].publicada = false;
    datos.solicitudes[0].fecha_cierre = sumarDias(-1);
    renderApp({ ruta: '/ofertas', datos });
    expect(screen.getByRole('status')).toHaveTextContent('No hay ofertas disponibles por ahora.');
  });

  it('filtra por cargo o ubicación', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/ofertas' });
    await user.type(screen.getByLabelText('Buscar ofertas'), 'calbuco');
    expect(screen.getAllByTestId('oferta')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Supervisor/a de Calidad' })).toBeInTheDocument();
  });

  it('el detalle muestra la descripción y los requisitos', async () => {
    const user = userEvent.setup();
    renderApp({ ruta: '/ofertas' });
    await user.click(screen.getByRole('link', { name: 'Ver oferta Supervisor/a de Calidad' }));
    expect(screen.getByRole('heading', { name: 'Requisitos' })).toBeInTheDocument();
    expect(screen.getByText('Conocimiento de HACCP y Buenas Prácticas de Manufactura')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Postular a este cargo' })).toBeInTheDocument();
  });

  it('una oferta no publicada no se puede ver por URL', () => {
    const datos = crearDatosIniciales();
    datos.solicitudes[1].publicada = false;
    renderApp({ ruta: '/ofertas/3', datos });
    expect(screen.getByRole('heading', { name: 'Oferta no disponible' })).toBeInTheDocument();
  });

  it('una oferta con plazo vencido no permite postular', () => {
    const datos = crearDatosIniciales();
    datos.solicitudes[0].fecha_cierre = sumarDias(-1);
    renderApp({ ruta: '/ofertas/1', datos });
    expect(screen.queryByRole('link', { name: 'Postular a este cargo' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('ya cerró');
  });
});

describe('Postulación pública con currículum', () => {
  const abrir = (datos) => renderApp({ ruta: '/ofertas/3/postular', datos });
  const llenar = async (user, email = 'nuevo.postulante@correo.test') => {
    await user.type(screen.getByLabelText('Nombre'), 'Nuevo');
    await user.type(screen.getByLabelText('Apellido'), 'Postulante');
    await user.type(screen.getByLabelText('Email'), email);
  };

  it('exige datos, currículum y consentimiento', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(screen.getByRole('button', { name: 'Enviar postulación' }));
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Debes adjuntar tu currículum (PDF o Word).')).toBeInTheDocument();
    expect(screen.getByText('Debes aceptar el uso de tus datos para el proceso de selección.')).toBeInTheDocument();
  });

  it('rechaza archivos que no son PDF ni Word', async () => {
    const user = userEvent.setup({ applyAccept: false });
    abrir();
    await subir(user, new File(['x'], 'foto.png', { type: 'image/png' }));
    expect(screen.getByRole('alert')).toHaveTextContent('solo se permiten archivos PDF o Word');
    expect(screen.queryByRole('list', { name: 'Archivos seleccionados' })).not.toBeInTheDocument();
  });

  it('permite quitar un archivo seleccionado', async () => {
    const user = userEvent.setup();
    abrir();
    await subir(user, cv());
    expect(await screen.findByText('mi_cv.pdf')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quitar mi_cv.pdf' }));
    expect(screen.queryByText('mi_cv.pdf')).not.toBeInTheDocument();
  });

  it('envía la postulación y deja al candidato con su currículum', async () => {
    const user = userEvent.setup();
    abrir();
    await llenar(user);
    await subir(user, cv());
    await screen.findByText('mi_cv.pdf');
    await user.click(screen.getByLabelText(/Autorizo el uso de mis datos/));
    await user.click(screen.getByRole('button', { name: 'Enviar postulación' }));
    expect(screen.getByRole('heading', { name: '¡Postulación enviada!' })).toBeInTheDocument();
  });

  it('no permite postular dos veces con el mismo correo al mismo cargo', async () => {
    const user = userEvent.setup();
    abrir();
    await llenar(user, 'camila.nunez@correo.test'); // Camila ya postuló a este cargo
    await subir(user, cv());
    await screen.findByText('mi_cv.pdf');
    await user.click(screen.getByLabelText(/Autorizo el uso de mis datos/));
    await user.click(screen.getByRole('button', { name: 'Enviar postulación' }));
    expect(screen.getByText('Ya existe una postulación con este correo para este cargo.')).toBeInTheDocument();
  });

  it('la postulación llega al sistema interno con sus datos y documentos', async () => {
    const user = userEvent.setup();
    const datos = crearDatosIniciales();
    abrir(datos);
    await llenar(user);
    await subir(user, cv('curriculum_nuevo.pdf'));
    await screen.findByText('curriculum_nuevo.pdf');
    await user.click(screen.getByLabelText(/Autorizo el uso de mis datos/));
    await user.click(screen.getByRole('button', { name: 'Enviar postulación' }));
    // Se verifica en la misma sesión de la app: login como analista y revisar la postulación nueva
    await user.click(screen.getByRole('link', { name: 'Volver a las ofertas' }));
    await user.click(screen.getByRole('link', { name: 'Acceso equipo' }));
    await user.click(screen.getByRole('button', { name: 'analista@pisys.test' }));
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    await user.click(await screen.findByRole('link', { name: 'Postulaciones' }));
    await user.click(screen.getByRole('link', { name: 'Ver detalle de Nuevo Postulante' }));
    expect(screen.getByText('Postulación web')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'curriculum_nuevo.pdf' })).toBeInTheDocument();
  });
});
