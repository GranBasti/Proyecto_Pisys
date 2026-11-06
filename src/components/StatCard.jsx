export default function StatCard({ titulo, valor, detalle }) {
  return (
    <div className="card stat-card h-100">
      <div className="card-body">
        <div className="text-secondary small text-uppercase">{titulo}</div>
        <div className="display-6 stat-value" data-testid="stat-valor">{valor}</div>
        {detalle && <div className="small text-secondary">{detalle}</div>}
      </div>
    </div>
  );
}
