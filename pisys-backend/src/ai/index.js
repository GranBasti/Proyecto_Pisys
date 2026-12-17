import { crearClaude } from './claude.js';
import { crearGemini } from './gemini.js';
import { crearMock } from './mock.js';

export function crearMotorIA(config, fetchFn) {
  if (config.ai.provider === 'gemini') {
    if (!config.ai.geminiKey) throw new Error('AI_PROVIDER=gemini requiere GEMINI_API_KEY.');
    return crearGemini({ apiKey: config.ai.geminiKey, modelo: config.ai.geminiModel, fetchFn });
  }
  if (config.ai.provider === 'claude') {
    if (!config.ai.claudeKey) throw new Error('AI_PROVIDER=claude requiere ANTHROPIC_API_KEY.');
    return crearClaude({ apiKey: config.ai.claudeKey, modelo: config.ai.claudeModel, fetchFn });
  }
  return crearMock();
}
