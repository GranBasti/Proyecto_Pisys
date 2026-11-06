import { useState } from 'react';
import { ACCEPT, MAX_BYTES, formatearTamano, leerArchivo, validarArchivo } from '../services/documentos.js';

// Selector de archivos adjuntos (PDF o Word). Controlado: recibe la lista y avisa con onChange.
// categorias: opciones de tipo de documento. archivos: [{ categoria, nombre_archivo, tamano, ... }]
export default function SubirArchivos({ id, etiqueta = 'Adjuntar documentos', categorias, archivos, onChange, error, ayuda }) {
  const [categoria, setCategoria] = useState(categorias[0]);
  const [problemas, setProblemas] = useState([]);
  const [leyendo, setLeyendo] = useState(false);

  const alElegir = async (e) => {
    const elegidos = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!elegidos.length) return;
    const nuevos = [];
    const errores = [];
    setLeyendo(true);
    for (const f of elegidos) {
      const v = validarArchivo(f);
      if (!v.ok) { errores.push(v.error); continue; }
      try { nuevos.push(await leerArchivo(f, categoria)); } catch (err) { errores.push(err.message); }
    }
    setLeyendo(false);
    setProblemas(errores);
    if (nuevos.length) onChange([...archivos, ...nuevos]);
  };

  const quitar = (indice) => onChange(archivos.filter((_, i) => i !== indice));

  return (
    <fieldset className="mb-3 caja-archivos">
      <legend className="form-label fs-6">{etiqueta}</legend>
      <div className="row g-2">
        <div className="col-sm-5">
          <label htmlFor={`${id}-categoria`} className="form-label small mb-1">Tipo de documento</label>
          <select id={`${id}-categoria`} className="form-select form-select-sm" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="col-sm-7">
          <label htmlFor={id} className="form-label small mb-1">Archivo</label>
          <input id={id} type="file" multiple accept={ACCEPT} className={`form-control form-control-sm ${error ? 'is-invalid' : ''}`} onChange={alElegir} aria-describedby={`${id}-ayuda`} />
        </div>
      </div>
      <div id={`${id}-ayuda`} className="form-text">
        {ayuda ?? `PDF o Word (.pdf, .doc, .docx), máximo ${formatearTamano(MAX_BYTES)} por archivo.`}
      </div>
      {leyendo && <div className="small text-secondary" role="status">Leyendo archivo…</div>}
      {problemas.map((p) => <div key={p} className="text-danger small" role="alert">{p}</div>)}
      {error && <div className="invalid-feedback d-block">{error}</div>}
      {archivos.length > 0 && (
        <ul className="list-group list-group-flush mt-2" aria-label="Archivos seleccionados">
          {archivos.map((a, i) => (
            <li key={`${a.nombre_archivo}-${i}`} className="list-group-item d-flex justify-content-between align-items-center px-0 bg-transparent">
              <span>
                <span className="badge text-bg-light me-2">{a.categoria}</span>
                {a.nombre_archivo} <small className="text-secondary">({formatearTamano(a.tamano)})</small>
              </span>
              <button type="button" className="btn btn-outline-danger btn-sm" aria-label={`Quitar ${a.nombre_archivo}`} onClick={() => quitar(i)}>Quitar</button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
