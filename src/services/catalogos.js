// Configuración de los 3 catálogos maestros (RF-01, RF-02, RF-03).
// Un solo componente genérico (CatalogoPage) los administra a todos.
export const CATALOGOS = {
  roles: {
    coleccion: 'roles', idKey: 'id_rol', campo: 'nombre_rol', max: 50,
    singular: 'rol', plural: 'Roles',
    enUso: (d, id) => d.empleados.some((e) => e.id_rol === id),
    mensajeUso: 'No se puede eliminar: hay empleados asociados a este rol.',
  },
  estados: {
    coleccion: 'estados', idKey: 'id_estado', campo: 'nombre_estado', max: 50,
    singular: 'estado', plural: 'Estados de postulación',
    enUso: (d, id) => d.historial.some((h) => h.id_estado === id),
    mensajeUso: 'No se puede eliminar: hay postulaciones con este estado en su historial.',
  },
  cargos: {
    coleccion: 'cargos', idKey: 'id_cargo', campo: 'nombre_cargo', max: 100,
    singular: 'cargo', plural: 'Cargos',
    enUso: (d, id) => d.detalles.some((x) => x.id_cargo === id),
    mensajeUso: 'No se puede eliminar: el cargo está ofertado en una solicitud.',
  },
};
