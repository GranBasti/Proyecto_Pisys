// Indica qué modelo de IA está conectado: así se distingue una prueba generada por un modelo real de una simulada.
import Icon from './Icon.jsx';
import { useCarga } from '../hooks/useCarga.js';
import { api } from '../lib/api.js';

export default function EstadoIA() {
  const { datos: ia, error } = useCarga(() => api.get('/api/ia/estado'), []);
  if (error || !ia) return null;
  const real = ia.real ?? ia.proveedor !== 'mock';
  return (
    <div className={`ia-estado ${real ? 'real' : 'simulada'}`} role="status">
      <Icon nombre={real ? 'check' : 'alerta'} tamano={18} />
      {real ? (
        <span><strong>IA conectada:</strong> {ia.proveedor} · {ia.modelo}. Las preguntas se generan con el modelo y siempre pasan por tu aprobación.</span>
      ) : (
        <span><strong>IA simulada:</strong> las preguntas salen de un banco local de demostración, no de un modelo. Para conectar uno, define <code>GEMINI_API_KEY</code> o <code>ANTHROPIC_API_KEY</code> en el <code>.env</code> del backend y reinícialo.</span>
      )}
    </div>
  );
}
