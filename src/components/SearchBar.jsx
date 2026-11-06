export default function SearchBar({ id = 'busqueda', etiqueta = 'Buscar', valor, onChange, placeholder = 'Escribe para buscar…' }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label visually-hidden">{etiqueta}</label>
      <input
        id={id}
        type="search"
        className="form-control"
        placeholder={placeholder}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
