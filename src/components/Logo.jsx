// Marca de la empresa: pez estilizado (dibujo propio en SVG) + nombre.
export default function Logo({ subtitulo = true }) {
  return (
    <span className="logo d-inline-flex align-items-center gap-2">
      <svg width="34" height="22" viewBox="0 0 34 22" role="img" aria-label="Logo PISYS" focusable="false">
        <path d="M2 11c5-8 15-9 22-3l8-5v16l-8-5C17 20 7 19 2 11z" fill="currentColor" />
        <circle cx="9" cy="9.5" r="1.4" fill="#fff" />
      </svg>
      <span className="logo-texto">
        <strong>PISYS</strong>
        {subtitulo && <small>Salmón · Talento</small>}
      </span>
    </span>
  );
}
