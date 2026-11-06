import { describe, it, expect } from 'vitest';
import { MAX_BYTES, extensionDe, formatearTamano, leerArchivo, validarArchivo } from './documentos.js';

const archivo = (nombre, contenido = 'hola', tipo = 'application/pdf') => new File([contenido], nombre, { type: tipo });

describe('documentos adjuntos', () => {
  it('extensionDe obtiene la extensión en minúsculas', () => {
    expect(extensionDe('CV Final.PDF')).toBe('pdf');
    expect(extensionDe('sin_extension')).toBe('');
    expect(extensionDe(undefined)).toBe('');
  });

  it('acepta PDF y Word', () => {
    ['cv.pdf', 'cv.doc', 'cv.docx', 'CV.DOCX'].forEach((n) => expect(validarArchivo(archivo(n)).ok).toBe(true));
  });

  it('rechaza otros formatos, archivos vacíos y archivos muy grandes', () => {
    expect(validarArchivo(archivo('foto.png')).error).toContain('solo se permiten archivos PDF o Word');
    expect(validarArchivo(archivo('vacio.pdf', '')).error).toContain('está vacío');
    expect(validarArchivo(archivo('grande.pdf', 'x'.repeat(MAX_BYTES + 1))).error).toContain('supera el tamaño máximo');
    expect(validarArchivo(null).ok).toBe(false);
  });

  it('formatearTamano usa B, KB y MB', () => {
    expect(formatearTamano(500)).toBe('500 B');
    expect(formatearTamano(2048)).toBe('2.0 KB');
    expect(formatearTamano(1024 * 1024)).toBe('1.0 MB');
  });

  it('leerArchivo devuelve los datos listos para guardar', async () => {
    const r = await leerArchivo(archivo('cv.pdf', 'contenido'), 'Currículum');
    expect(r).toMatchObject({ categoria: 'Currículum', nombre_archivo: 'cv.pdf', tipo_mime: 'application/pdf', tamano: 9 });
    expect(r.contenido.startsWith('data:application/pdf;base64,')).toBe(true);
  });
});
