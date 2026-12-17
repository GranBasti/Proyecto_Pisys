// Carga el archivo .env (si existe) en process.env. Las variables ya definidas en el
// entorno tienen prioridad. Solo lo llaman el arranque y los scripts, no los tests.
export function cargarEnv(ruta = '.env') {
  try {
    process.loadEnvFile(ruta);
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
}
