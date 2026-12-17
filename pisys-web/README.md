# PISYS Web (EVA3) — portal de empleo y panel de reclutamiento

Frontend en **React 18 + Vite + Bootstrap 5** que consume por HTTP la API de `pisys-backend` (JWT con roles).

## Puesta en marcha (demo local)

1. Backend en `http://localhost:3000` (ver el README de `pisys-backend`). Con `PUBLIC_URL=http://localhost:5173` y `CORS_ORIGIN=http://localhost:5173` en su `.env`, para que los enlaces de pruebas apunten a esta app.
2. En esta carpeta:
   ```bash
   npm install
   npm run dev        # http://localhost:5173
   ```
   En desarrollo Vite reenvía `/api` al backend (cambia el destino con `VITE_PROXY`). Si la API vive en otro dominio, define `VITE_API_URL` antes de `npm run build`.
3. Ingreso del equipo: `/login`. Con los datos de demostración (`SEED_DEMO=true` en el backend): `admin@pisys.test`, `analista@pisys.test` y `evaluador@pisys.test`, contraseña `SEED_PASSWORD` (por defecto `Pisys#2026`). Con Oracle real, los usuarios son los empleados de la base. Portal público: `/portal`.

## Qué hay

| Zona | Rutas | Quién |
|---|---|---|
| Público | `/portal`, `/portal/ofertas/:id` (postular con CV), `/prueba/:token` (prueba psicolaboral) | cualquiera |
| Panel | `/panel` (métricas, gráficos, alertas, próximas entrevistas) | todos los roles internos |
| Reclutamiento | `/ofertas`, `/solicitudes`, `/candidatos` (ficha con carpeta del postulante), `/postulaciones` | analista y admin (el evaluador ve solicitudes y postulaciones) |
| Evaluación | `/entrevistas` (calendario), `/evaluaciones`, `/pruebas` (pruebas e informes de IA) | según rol |
| Administración | `/usuarios` | solo administrador |

El menú oculta lo que cada rol no puede usar, pero la protección real es la del backend (403).

### Pantallas destacadas
- **Panel:** cada métrica es una tarjeta centrada (icono, cifra, texto) de igual altura, para que las cifras queden alineadas.
- **Postulaciones:** una tarjeta por persona, en secciones: Contacto, Proceso de selección (entrevistas, promedio, próxima entrevista), Pruebas e informes de IA y Documentos. Desde ahí se abre la postulación o la carpeta.
- **Carpeta del postulante** (ficha del candidato): resumen de documentos y espacio usado, descarga, subida de documentos (PDF, Word, PNG, JPG; con tipo y postulación opcional), borrado de adjuntos (el currículum se conserva), postulaciones con sus pruebas e informes, y actividad reciente.
- **Entrevistas:** en el calendario, el número del día va arriba a la izquierda y las entrevistas agendadas se muestran como una etiqueta con icono de personas; una leyenda lo explica.
- **Pruebas e IA:** un aviso indica si hay un modelo conectado ("IA conectada: proveedor · modelo") o si se usa el generador simulado. La IA siempre es apoyo: cada informe queda **pendiente** hasta que una persona lo acepta o rechaza con un comentario, y toda plantilla nace en borrador.

Para conectar Gemini o Claude, véase la sección "IA de apoyo" del README del backend.

## Pruebas y cobertura

```bash
npm test             # Vitest + React Testing Library (jsdom), API simulada con fetch: 123 pruebas
npm run coverage     # el umbral de 85 % de líneas está en vite.config.js; falla si no se alcanza
```

Las pruebas viven junto al código en carpetas `__tests__` (lib, hooks, componentes, contexto e integración de páginas con la app completa). Cada archivo de test va en la carpeta del módulo que prueba: por ejemplo, el test de `src/lib/api.js` está en `src/lib/__tests__/api.test.js`; un duplicado en otra carpeta falla por no encontrar `../api.js`.

## Producción

`npm run build` genera `dist/`. Sírvelo con **fallback a `index.html`** (la app usa rutas del navegador: `/panel`, `/prueba/<token>`…). Ejemplo con nginx: `try_files $uri /index.html;`.

## Límites conocidos

- Los selectores de la interfaz (responsables, ofertas) cargan hasta 50 elementos, el máximo de página del backend.
- Fuentes desde Google Fonts: sin internet se usan las del sistema.
- El token JWT se guarda en `sessionStorage` (se pierde al cerrar la pestaña, a propósito).
- Las pruebas simulan la API: el recorrido real contra Oracle y MongoDB se verifica a mano.
