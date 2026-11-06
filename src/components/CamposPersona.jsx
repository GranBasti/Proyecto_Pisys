import FormField from './FormField.jsx';

// Campos comunes de una persona (candidato o empleado). Se usa en el formulario interno
// del analista y en el formulario público de postulación: así ambos piden lo mismo.
export default function CamposPersona({ valores, onCambio, errores = {}, prefijo = '' }) {
  const campo = (nombre, label, extra = {}) => (
    <FormField
      id={`${prefijo}${nombre}`}
      label={label}
      value={valores[nombre] ?? ''}
      onChange={(e) => onCambio(nombre, e.target.value)}
      error={errores[nombre]}
      {...extra}
    />
  );
  return (
    <>
      {campo('nombre', 'Nombre', { autoComplete: 'given-name' })}
      {campo('apellido', 'Apellido', { autoComplete: 'family-name' })}
      {campo('email', 'Email', { type: 'email', autoComplete: 'email' })}
      {campo('telefono', 'Teléfono (opcional)', { autoComplete: 'tel' })}
      {campo('direccion', 'Dirección (opcional)', { autoComplete: 'street-address' })}
    </>
  );
}
