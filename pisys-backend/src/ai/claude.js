// Adaptador de Claude (API Messages de Anthropic). Mismo contrato que Gemini: solo recibe datos anonimizados.
import { servicioNoDisponible } from '../http/errors.js';
import { crearOperaciones, extraerJson, SISTEMA } from './prompts.js';

const URL_API = 'https://api.anthropic.com/v1/messages';

export function crearClaude({ apiKey, modelo, fetchFn = globalThis.fetch, timeoutMs = 60000 }) {
  async function generarJson(instruccion) {
    let respuesta;
    try {
      respuesta = await fetchFn(URL_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model: modelo,
          max_tokens: 4096,
          temperature: 0.4,
          system: SISTEMA,
          messages: [{ role: 'user', content: instruccion }],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw servicioNoDisponible('No se pudo contactar al servicio de IA. Intenta nuevamente.');
    }
    if (respuesta.status === 401 || respuesta.status === 403) throw servicioNoDisponible('La clave de la IA no es válida o no tiene permiso. Revisa ANTHROPIC_API_KEY.');
    if (respuesta.status === 429 || respuesta.status === 529) throw servicioNoDisponible('El servicio de IA está saturado o alcanzó su límite de uso. Intenta más tarde.');
    if (!respuesta.ok) throw servicioNoDisponible(`El servicio de IA respondió con error (${respuesta.status}).`);
    const datos = await respuesta.json();
    const texto = (datos?.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    try {
      return extraerJson(texto);
    } catch {
      throw servicioNoDisponible('La IA devolvió una respuesta que no se pudo interpretar.');
    }
  }

  return { nombre: 'claude', modelo, descripcion: 'Claude de Anthropic (API Messages).', ...crearOperaciones(generarJson) };
}
