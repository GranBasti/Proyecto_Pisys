import { formatearFecha } from '../services/selectores.js';
import StatusBadge from './StatusBadge.jsx';

// Línea de tiempo de estados de una postulación (RF-16)
export default function Timeline({ eventos }) {
  if (!eventos.length) return <p className="text-secondary">Sin movimientos registrados.</p>;
  return (
    <ol className="timeline list-unstyled mb-0" aria-label="Historial de estados">
      {eventos.map((ev) => (
        <li key={ev.id_historial} className="timeline-item">
          <StatusBadge nombre={ev.estado?.nombre_estado} />
          <span className="ms-2 small text-secondary">{formatearFecha(ev.fecha_cambio)}</span>
        </li>
      ))}
    </ol>
  );
}
