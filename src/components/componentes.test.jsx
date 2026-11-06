import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataTable from './DataTable.jsx';
import FormField from './FormField.jsx';
import Mensaje from './Mensaje.jsx';
import SearchBar from './SearchBar.jsx';
import StatCard from './StatCard.jsx';
import StatusBadge from './StatusBadge.jsx';
import Timeline from './Timeline.jsx';

describe('FormField', () => {
  it('asocia la etiqueta con el control', () => {
    render(<FormField id="nombre" label="Nombre" defaultValue="Ana" />);
    expect(screen.getByLabelText('Nombre')).toHaveValue('Ana');
  });

  it('muestra el error y marca el campo como inválido (accesibilidad)', () => {
    render(<FormField id="email" label="Email" error="Email obligatorio" />);
    const campo = screen.getByLabelText('Email');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription('Email obligatorio');
    expect(campo).toHaveClass('is-invalid');
  });

  it('sin error no marca el campo', () => {
    render(<FormField id="email" label="Email" />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'false');
  });

  it('funciona como select con opciones', async () => {
    const user = userEvent.setup();
    render(
      <FormField id="rol" label="Rol" as="select" defaultValue="">
        <option value="">Elige…</option>
        <option value="1">Analista</option>
      </FormField>,
    );
    await user.selectOptions(screen.getByLabelText('Rol'), 'Analista');
    expect(screen.getByLabelText('Rol')).toHaveValue('1');
  });

  it('llama a onChange al escribir', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormField id="x" label="X" onChange={onChange} />);
    await user.type(screen.getByLabelText('X'), 'ab');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe('DataTable', () => {
  const columnas = [
    { clave: 'id', titulo: 'ID' },
    { clave: 'nombre', titulo: 'Nombre', render: (f) => <strong>{f.nombre.toUpperCase()}</strong> },
  ];
  const filas = [{ id: 1, nombre: 'ana' }, { id: 2, nombre: 'beto' }];

  it('muestra encabezados y filas', () => {
    render(<DataTable columnas={columnas} filas={filas} claveFila="id" />);
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['ID', 'Nombre']);
    expect(screen.getAllByRole('row')).toHaveLength(3); // encabezado + 2 filas
  });

  it('usa render personalizado en las celdas', () => {
    render(<DataTable columnas={columnas} filas={filas} claveFila="id" />);
    expect(screen.getByText('ANA')).toBeInTheDocument();
  });

  it('muestra un mensaje cuando no hay filas', () => {
    render(<DataTable columnas={columnas} filas={[]} claveFila="id" vacio="Nada por aquí" />);
    expect(screen.getByRole('status')).toHaveTextContent('Nada por aquí');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

describe('StatusBadge', () => {
  it.each([
    ['Aprobado', 'text-bg-success'],
    ['Rechazado', 'text-bg-danger'],
    ['En Revisión', 'text-bg-warning'],
    ['Postulado', 'text-bg-secondary'],
    ['Otro estado', 'text-bg-info'],
  ])('%s usa la clase %s', (nombre, clase) => {
    render(<StatusBadge nombre={nombre} />);
    expect(screen.getByText(nombre)).toHaveClass(clase);
  });

  it('sin nombre muestra "Sin estado"', () => {
    render(<StatusBadge />);
    expect(screen.getByText('Sin estado')).toBeInTheDocument();
  });
});

describe('Timeline', () => {
  it('lista los estados en el orden recibido', () => {
    const eventos = [
      { id_historial: 1, estado: { nombre_estado: 'Postulado' }, fecha_cambio: '2026-10-01T10:00:00' },
      { id_historial: 2, estado: { nombre_estado: 'Aprobado' }, fecha_cambio: '2026-10-05T09:30:00' },
    ];
    render(<Timeline eventos={eventos} />);
    const items = within(screen.getByRole('list', { name: 'Historial de estados' })).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Postulado');
    expect(items[1]).toHaveTextContent('05-10-2026 09:30');
  });

  it('sin eventos muestra un aviso', () => {
    render(<Timeline eventos={[]} />);
    expect(screen.getByText('Sin movimientos registrados.')).toBeInTheDocument();
  });
});

describe('SearchBar, StatCard y Mensaje', () => {
  it('SearchBar avisa cada vez que cambia el texto', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchBar valor="" onChange={onChange} etiqueta="Buscar candidatos" />);
    await user.type(screen.getByLabelText('Buscar candidatos'), 'a');
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('StatCard muestra título, valor y detalle', () => {
    render(<StatCard titulo="Candidatos" valor={12} detalle="registrados" />);
    expect(screen.getByText('Candidatos')).toBeInTheDocument();
    expect(screen.getByTestId('stat-valor')).toHaveTextContent('12');
    expect(screen.getByText('registrados')).toBeInTheDocument();
  });

  it('Mensaje de error usa role=alert y no renderiza si está vacío', () => {
    const { rerender } = render(<Mensaje tipo="danger">Falló</Mensaje>);
    expect(screen.getByRole('alert')).toHaveTextContent('Falló');
    rerender(<Mensaje tipo="danger">{''}</Mensaje>);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
