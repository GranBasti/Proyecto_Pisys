# PISYS · Frontend (primera entrega)

Sistema web de **Reclutamiento y Evaluación de Candidatos** para una empresa dedicada a la **comercialización de salmón**. Esta es la primera entrega del frontend (MVP) basada en
el informe Scrum, la presentación PISYS y el modelo de datos SQL (11 tablas).

> Usa **datos ficticios** guardados en el navegador (no hay backend todavía). El inicio de sesión es simulado.
> Los archivos adjuntos (PDF/Word, máx. 1 MB) se guardan en el navegador como sustituto del campo BLOB de Oracle
> (ver `sql/04_cambios_modelo.sql`). El almacenamiento del navegador es limitado (~5 MB): si se llena, la app avisa.

## Novedades de esta iteración

- **Sitio público** (`/ofertas`): cualquier persona ve las ofertas publicadas, sus requisitos y postula adjuntando su currículum.
- **Solicitudes de cargos** (antes "de evaluación"): título, descripción, ubicación, fecha de cierre, y por cada cargo sus **requisitos**.
  Se **publican / despublican** desde el sistema (solo si tienen al menos un cargo con requisitos).
- **Candidatos con documentos**: el analista registra un candidato y adjunta CV u otros documentos; el candidato también puede
  postular por su cuenta con el mismo formulario (`CamposPersona`). Ficha del candidato en `/candidatos/:id`.
- **Postulaciones** muestran todos los datos del postulante, sus documentos y las evaluaciones con sus archivos.
- **Evaluación final con adjuntos**: pruebas técnicas, test psicológicos, informes.
- **Nuevo estilo** para el rubro del salmón (logo, paleta océano + salmón, tema claro).

## Tecnologías

| Para qué | Qué se usa |
|---|---|
| Interfaz | React 18 + Vite |
| Navegación | react-router-dom v6 |
| Diseño responsive | Bootstrap 5 (CSS) + un tema propio azul océano / salmón (`src/index.css`) |
| Pruebas unitarias | Vitest + React Testing Library + jsdom |

## Cómo ejecutarlo

Requiere Node.js 18 o superior.

```bash
npm install        # instala las dependencias (solo la primera vez)
npm run dev        # servidor de desarrollo -> http://localhost:5173
npm test           # ejecuta todas las pruebas una vez
npm run test:watch # pruebas en modo vigilancia
npm run coverage   # pruebas + informe de cobertura (carpeta coverage/)
npm run build      # versión de producción (carpeta dist/)
```

### Usuarios de demostración (contraseña `pisys123`)

| Correo | Rol | Qué puede ver |
|---|---|---|
| admin@pisys.test | Administrador | Todo, incluidos catálogos y empleados |
| lider@pisys.test | Líder evaluador | Módulos de reclutamiento |
| analista@pisys.test | Analista | Módulos de reclutamiento (agenda de entrevistas solo la propia) |

En el panel, el administrador tiene un botón para **restablecer los datos de demostración**.

## Estructura del proyecto

```
src/
├── main.jsx               Punto de entrada (BrowserRouter)
├── App.jsx                Mapa de rutas y proveedores
├── index.css              Tema y estilos del layout
├── data/
│   ├── seed.js            Datos ficticios (modelo SQL + documentos y requisitos)
│   └── menu.js            Menú lateral y permisos por rol
├── context/
│   ├── DataContext.jsx    Estado global + acciones (validan antes de guardar)
│   ├── reducer.js         Único lugar donde se modifican los datos
│   └── AuthContext.jsx    Sesión simulada
├── services/
│   ├── rules.js           Reglas de negocio y validaciones (funciones puras)
│   ├── selectores.js      Consultas sobre los datos (equivalen a los JOIN)
│   ├── documentos.js      Validar y leer archivos adjuntos (PDF/Word, 1 MB)
│   └── catalogos.js       Configuración de Roles, Estados y Cargos
├── components/            Layout, Sidebar, FormField, DataTable, Timeline, StatusBadge…
├── pages/                 Una página por módulo
└── test/                  Configuración y utilidades de pruebas
```

Idea principal: **las reglas viven en `services/rules.js`** como funciones puras (sin React), por eso son fáciles de probar.
Las páginas solo muestran formularios y mensajes; los componentes reutilizables evitan repetir código
(por ejemplo, `CatalogoPage` sirve para Roles, Estados y Cargos, y `PersonasPage` para Candidatos y Empleados).

## Rutas

| Ruta | Página | Acceso |
|---|---|---|
| `/login` | Inicio de sesión del equipo | Público |
| `/panel` | Resumen y postulaciones por estado | Todos |
| `/ofertas` · `/ofertas/:id` · `/ofertas/:id/postular` | Sitio público: ofertas, requisitos y postulación con CV | Público |
| `/candidatos` · `/candidatos/:id` | Base de talentos y ficha con documentos | Todos |
| `/solicitudes` | Solicitudes de cargos, requisitos y publicación | Todos |
| `/postulaciones` · `/postulaciones/:id` | Postulaciones, línea de tiempo y cambio de estado | Todos |
| `/entrevistas` | Programar entrevistas y agenda | Todos |
| `/evaluaciones` | Registrar evaluaciones y ranking por cargo | Todos |
| `/empleados`, `/catalogos/roles`, `/catalogos/estados`, `/catalogos/cargos` | Administración | Solo Administrador |

## Diseño responsive

Se usa la grilla de Bootstrap 5 (`row`, `col-lg-4`, `col-lg-8`, `col-6 col-lg-3`…) y tablas con `table-responsive`.
Bajo 992 px el menú lateral se oculta y se abre con el botón **☰ Menú** de la barra superior (ver `Layout.jsx` y `index.css`).

## Requisitos del informe cubiertos en esta entrega

| Requisito | Estado | Observación |
|---|---|---|
| RF-01, RF-02, RF-03 Catálogos | ✔ | Se puede crear, editar y eliminar. No se elimina un registro en uso. (No hay "desactivar" aún.) |
| RF-04, RF-05 Empleados | ✔ | Registro, búsqueda y edición. |
| RF-06 Inicio de sesión por rol | ✔ simulado | Sin backend: contraseña de demostración. |
| RF-07 a RF-10 Candidatos | ✔ | Registro con documentos, búsqueda, edición y detección de email duplicado. |
| RF-11, RF-12, RF-13 Solicitudes | ✔ | Crear, agregar/quitar cargos con requisitos, publicar y consultar. |
| RF-14 a RF-17 Postulaciones | ✔ | Postular, cambiar estado con historial, línea de tiempo y filtro por estado. |
| RF-18, RF-19 Entrevistas | ✔ | Programar (sin fechas pasadas ni choques de agenda) y agenda por usuario. |
| RF-20, RF-21 Evaluaciones | ✔ | Nota de 0 a 100, una por entrevista y ranking por cargo. |
| RF-22 Reportes | Parcial | Conteo de postulaciones por estado en el panel; falta exportar. |
| RNF-03, RNF-04, RNF-10 | Parcial | Reglas de integridad en el frontend, diseño responsive, navegadores modernos. |

Quedan para próximas entregas: almacenar los archivos en Oracle (BLOB) mediante una API, validación de archivos en el servidor, conexión con la base de datos Oracle (API), login real con contraseñas cifradas,
auditoría (quién hizo cada cambio), exportación de reportes y paginación.

## Pruebas (Vitest)

Se ejecutan con `npm test`. La configuración está en `vite.config.js` (entorno `jsdom`, funciones globales) y
`src/test/setup.js` (matchers de `jest-dom` y limpieza entre pruebas). Archivos:

| Archivo | Qué prueba |
|---|---|
| `services/rules.test.js` | Validaciones y reglas de negocio (criterios de aceptación) |
| `services/selectores.test.js` | Estado actual, historial, ranking, ofertas públicas, documentos |
| `services/documentos.test.js` | Validación y lectura de archivos adjuntos |
| `pages/ofertas.test.jsx` | Sitio público, detalle con requisitos y postulación con CV |
| `context/reducer.test.js` | Que el reducer agregue, edite, elimine y registre historial |
| `context/DataContext.test.jsx` | Persistencia en `localStorage`, reinicio de datos y sesión |
| `components/componentes.test.jsx` | FormField, DataTable, StatusBadge, Timeline, SearchBar, StatCard, Mensaje |
| `pages/acceso.test.jsx` | Login, rutas protegidas, permisos por rol, menú responsive, 404 y panel |
| `pages/catalogos.test.jsx` | CRUD de roles, estados y cargos |
| `pages/personas.test.jsx` | Candidatos y empleados (búsqueda, duplicados, edición, documentos) |
| `pages/postulaciones.test.jsx` | Solicitudes de cargos (requisitos, publicar), postulaciones y cambio de estado |
| `pages/entrevistas.test.jsx` | Agenda y programación de entrevistas |
| `pages/evaluaciones.test.jsx` | Registro de evaluaciones, documentos de evaluación y ranking |

Conceptos aplicados: configuración del entorno de pruebas, pruebas unitarias de funciones puras, pruebas de
componentes que simulan al usuario (`userEvent`), consultas accesibles (`getByRole`, `getByLabelText`), aislamiento
de cada prueba (datos nuevos y storage limpio) y un *spy* (`vi.spyOn`) para silenciar un error esperado.
Como Vitest usa la misma forma que Jasmine (`describe`, `it`, `expect`), las pruebas se leen igual.
