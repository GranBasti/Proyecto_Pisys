// Adaptador de Google Gemini (API REST generateContent). Solo recibe datos ya anonimizados.
import { servicioNoDisponible } from '../http/errors.js';
import { crearOperaciones, extraerJson, SISTEMA } from './prompts.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export function crearGemini({ apiKey, modelo, fetchFn = globalThis.fetch, timeoutMs = 120000 }) {
  async function generarJson(instruccion) {
    let respuesta;
    try {
      respuesta = await fetchFn(`${BASE}/${modelo}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SISTEMA }] },
          contents: [{ role: 'user', parts: [{ text: instruccion }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      console.error('[IA] Gemini no respondió:', err.cause?.code ?? err.name, err.message);
      throw servicioNoDisponible('No se pudo contactar al servicio de IA. Intenta nuevamente.');
    }
    if (respuesta.status === 429) throw servicioNoDisponible('Se alcanzó el límite de uso del plan gratuito de IA. Intenta más tarde.');
    if (!respuesta.ok) throw servicioNoDisponible(`El servicio de IA respondió con error (${respuesta.status}).`);
    const datos = await respuesta.json();
    const texto = datos?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';
    try {
      return extraerJson(texto);
    } catch (err) {
      console.error('[IA] Gemini no respondió:', err.cause?.code ?? err.name, err.message);
      throw servicioNoDisponible('No se pudo contactar al servicio de IA. Intenta nuevamente.');
    }
  }

  return { nombre: 'gemini', modelo, descripcion: 'Google Gemini (API REST).', ...crearOperaciones(generarJson) };
}
