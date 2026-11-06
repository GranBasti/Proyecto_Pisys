const COLORES = {
  Postulado: 'secondary',
  'En Revisión': 'warning',
  Aprobado: 'success',
  Rechazado: 'danger',
};

export default function StatusBadge({ nombre }) {
  if (!nombre) return <span className="badge text-bg-secondary">Sin estado</span>;
  return <span className={`badge text-bg-${COLORES[nombre] ?? 'info'}`}>{nombre}</span>;
}
