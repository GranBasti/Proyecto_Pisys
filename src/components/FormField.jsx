// Campo de formulario reutilizable: label + control + mensaje de error accesible.
// as = 'input' | 'select' | 'textarea'
export default function FormField({ id, label, error, ayuda, as: Control = 'input', className = '', children, ...rest }) {
  const clase = Control === 'select' ? 'form-select' : 'form-control';
  const errorId = `${id}-error`;
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{label}</label>
      <Control
        id={id}
        className={`${clase} ${error ? 'is-invalid' : ''} ${className}`.trim()}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      >
        {children}
      </Control>
      {ayuda && !error && <div className="form-text">{ayuda}</div>}
      {error && <div id={errorId} className="invalid-feedback d-block">{error}</div>}
    </div>
  );
}
