// Manejo de archivos adjuntos (currículum, pruebas, test psicológicos…).
// En esta entrega los archivos se guardan dentro del navegador (como "data URL");
// en la versión con base de datos Oracle se guardarán en una columna BLOB (ver sql/04_cambios_modelo.sql).

export const MAX_BYTES = 1024 * 1024; // 1 MB por archivo
export const EXTENSIONES = ['pdf', 'doc', 'docx'];
export const ACCEPT = '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const CATEGORIA_CV = 'Currículum';
export const CATEGORIAS_CANDIDATO = [CATEGORIA_CV, 'Certificado o título', 'Carta de recomendación', 'Otro'];
export const CATEGORIAS_EVALUACION = ['Prueba técnica', 'Test psicológico', 'Informe de entrevista', 'Otro'];

const MIME = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export const extensionDe = (nombre) => {
  const partes = String(nombre ?? '').toLowerCase().split('.');
  return partes.length > 1 ? partes[partes.length - 1] : '';
};

// Devuelve { ok: true } o { ok: false, error }
export function validarArchivo(archivo) {
  if (!archivo) return { ok: false, error: 'No se seleccionó ningún archivo.' };
  if (!EXTENSIONES.includes(extensionDe(archivo.name))) {
    return { ok: false, error: `"${archivo.name}": solo se permiten archivos PDF o Word (.pdf, .doc, .docx).` };
  }
  if (archivo.size === 0) return { ok: false, error: `"${archivo.name}" está vacío.` };
  if (archivo.size > MAX_BYTES) {
    return { ok: false, error: `"${archivo.name}" supera el tamaño máximo de ${formatearTamano(MAX_BYTES)}.` };
  }
  return { ok: true };
}

export function formatearTamano(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Lee el archivo y lo deja listo para guardarse: { categoria, nombre_archivo, tipo_mime, tamano, contenido }
export function leerArchivo(archivo, categoria) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve({
      categoria,
      nombre_archivo: archivo.name,
      tipo_mime: archivo.type || MIME[extensionDe(archivo.name)] || 'application/octet-stream',
      tamano: archivo.size,
      contenido: lector.result,
    });
    lector.onerror = () => reject(new Error(`No se pudo leer "${archivo.name}".`));
    lector.readAsDataURL(archivo);
  });
}
