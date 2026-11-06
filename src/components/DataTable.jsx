// Tabla genérica. columnas: [{ clave, titulo, render?(fila) }]
export default function DataTable({ columnas, filas, claveFila, vacio = 'No hay registros para mostrar.' }) {
  if (!filas.length) {
    return <div className="alert alert-secondary mb-0" role="status">{vacio}</div>;
  }
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead>
          <tr>{columnas.map((c) => <th key={c.clave} scope="col">{c.titulo}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={fila[claveFila]}>
              {columnas.map((c) => <td key={c.clave}>{c.render ? c.render(fila) : fila[c.clave]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
