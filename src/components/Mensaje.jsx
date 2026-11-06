// Mensaje de retroalimentación (éxito o error)
export default function Mensaje({ tipo = 'success', children }) {
  if (!children) return null;
  return (
    <div className={`alert alert-${tipo} py-2`} role={tipo === 'danger' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
