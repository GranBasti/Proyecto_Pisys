import { formatearFecha } from '../services/selectores.js';
import { formatearTamano } from '../services/documentos.js';

// Muestra documentos ya guardados, con enlace de descarga. Si recibe onEliminar, agrega el botón.
export default function ListaDocumentos({ documentos, vacio = 'Sin documentos adjuntos.', onEliminar }) {
  if (!documentos.length) return <p className="text-secondary small mb-0">{vacio}</p>;
  return (
    <ul className="list-group list-group-flush" aria-label="Documentos adjuntos">
      {documentos.map((d) => (
        <li key={d.id_documento} className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 px-0 bg-transparent">
          <span>
            <span className="badge text-bg-light me-2">{d.categoria}</span>
            <a href={d.contenido} download={d.nombre_archivo}>{d.nombre_archivo}</a>{' '}
            <small className="text-secondary">({formatearTamano(d.tamano)} · {formatearFecha(d.fecha_carga)})</small>
          </span>
          {onEliminar && (
            <button type="button" className="btn btn-outline-danger btn-sm" aria-label={`Eliminar ${d.nombre_archivo}`} onClick={() => onEliminar(d.id_documento)}>Eliminar</button>
          )}
        </li>
      ))}
    </ul>
  );
}
