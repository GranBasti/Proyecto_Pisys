// Almacenamiento interno: una carpeta privada por candidato dentro de STORAGE_DIR.
// Nunca se sirve como estático: los archivos solo salen por la API (con control de acceso y auditoría).
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';

/** "  Ñandú  Pérez!! " -> "nandu-perez" */
export function slug(texto) {
  const s = String(texto ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s || 'candidato';
}

export class AlmacenCarpetas {
  constructor(raiz) {
    this.raiz = resolve(raiz);
  }

  /** Nombre único y no adivinable: nombre-apellido-<12 hex>. */
  nombreCarpeta(nombre, apellido) {
    return `${slug(`${nombre} ${apellido}`)}-${randomBytes(6).toString('hex')}`;
  }

  /** Resuelve una ruta relativa y rechaza cualquier intento de salir de la raíz (../). */
  #dentro(...partes) {
    const ruta = resolve(this.raiz, ...partes);
    if (ruta !== this.raiz && !ruta.startsWith(this.raiz + sep)) throw new Error('Ruta fuera del almacenamiento.');
    if (ruta === this.raiz) throw new Error('Ruta fuera del almacenamiento.');
    return ruta;
  }

  async crearCarpeta(nombre) {
    await mkdir(this.#dentro(nombre), { recursive: true });
  }

  /** Guarda sin sobrescribir (flag 'wx'). Devuelve la ruta relativa para guardar en la BD. */
  async guardar(carpeta, nombreArchivo, datos) {
    const completa = this.#dentro(carpeta, nombreArchivo);
    await mkdir(dirname(completa), { recursive: true });
    await writeFile(completa, datos, { flag: 'wx' });
    return join(carpeta, nombreArchivo).split(sep).join('/');
  }

  async leer(rutaRelativa) {
    return readFile(this.#dentro(rutaRelativa));
  }

  async eliminarArchivo(rutaRelativa) {
    await rm(this.#dentro(rutaRelativa), { force: true });
  }

  async eliminarCarpeta(nombre) {
    await rm(this.#dentro(nombre), { recursive: true, force: true });
  }
}
