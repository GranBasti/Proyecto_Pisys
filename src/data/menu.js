// Menú lateral y permisos por rol. roles: null = cualquier usuario autenticado.
export const ADMIN = 'Administrador';

export const MENU = [
  { ruta: '/panel', etiqueta: 'Panel', roles: null, grupo: 'Reclutamiento' },
  { ruta: '/candidatos', etiqueta: 'Candidatos', roles: null, grupo: 'Reclutamiento' },
  { ruta: '/solicitudes', etiqueta: 'Solicitudes de cargos', roles: null, grupo: 'Reclutamiento' },
  { ruta: '/postulaciones', etiqueta: 'Postulaciones', roles: null, grupo: 'Reclutamiento' },
  { ruta: '/entrevistas', etiqueta: 'Entrevistas', roles: null, grupo: 'Reclutamiento' },
  { ruta: '/evaluaciones', etiqueta: 'Evaluaciones', roles: null, grupo: 'Reclutamiento' },
  { ruta: '/empleados', etiqueta: 'Empleados', roles: [ADMIN], grupo: 'Administración' },
  { ruta: '/catalogos/roles', etiqueta: 'Roles', roles: [ADMIN], grupo: 'Administración' },
  { ruta: '/catalogos/estados', etiqueta: 'Estados', roles: [ADMIN], grupo: 'Administración' },
  { ruta: '/catalogos/cargos', etiqueta: 'Cargos', roles: [ADMIN], grupo: 'Administración' },
];

export const menuParaRol = (nombreRol) => MENU.filter((m) => !m.roles || m.roles.includes(nombreRol));
