import { useOrders, useProducts } from '../../hooks/useStore';
import { ALL_STATUSES } from '../../types';
import { dateTime, hasLowStock, money, totalStock } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';

export default function Dashboard() {
  const orders = useOrders();
  const products = useProducts();
  const sales = orders.filter((o) => o.status === 'Entregado').reduce((s, o) => s + o.total, 0);
  const low = products.filter(hasLowStock);
  const pending = orders.filter((o) => o.status === 'Pendiente').length;
  const max = Math.max(1, ...ALL_STATUSES.map((s) => orders.filter((o) => o.status === s).length));
  const kpis = [
    { label: 'Total de ventas', value: money(sales), hint: 'Pedidos entregados' },
    { label: 'Pedidos', value: String(orders.length), hint: 'Todos los estados' },
    { label: 'Productos', value: String(products.length), hint: `${products.filter((p) => p.published).length} publicados` },
    { label: 'Bajo stock', value: String(low.length), hint: 'Productos con una variante en 3 o menos', warn: low.length > 0 },
    { label: 'Pendientes', value: String(pending), hint: 'Por confirmar', warn: pending > 0 },
  ];
  return (
    <>
      <h1 className="a-title">Resumen</h1>
      <div className="kpis">
        {kpis.map((k) => (
          <div className={`kpi ${k.warn ? 'warn' : ''}`} key={k.label}>
            <span className="muted small">{k.label}</span><strong>{k.value}</strong><span className="muted small">{k.hint}</span>
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <div className="panel">
          <h3>Pedidos por estado</h3>
          {ALL_STATUSES.map((s) => {
            const n = orders.filter((o) => o.status === s).length;
            return (
              <div className="bar-row" key={s}>
                <span>{s}</span>
                <div className="bar"><i style={{ width: `${(n / max) * 100}%` }} /></div>
                <b>{n}</b>
              </div>
            );
          })}
        </div>
        <div className="panel">
          <h3>Productos con bajo stock</h3>
          {low.length === 0 ? <p className="muted">Todo el inventario está en niveles normales.</p> : (
            <ul className="plain-list">
              {low.map((p) => <li key={p.id}><span>{p.name}</span><span className="muted">{totalStock(p)} en total</span></li>)}
            </ul>
          )}
        </div>
      </div>
      <div className="panel">
        <h3>Pedidos recientes</h3>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Código</th><th>Cliente</th><th>Fecha</th><th className="r">Total</th><th>Estado</th></tr></thead>
            <tbody>
              {orders.slice(0, 5).map((o) => (
                <tr key={o.code}><td><b>{o.code}</b></td><td>{o.customerName}</td><td>{dateTime(o.createdAt)}</td><td className="r">{money(o.total)}</td><td><StatusBadge status={o.status} /></td></tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={5} className="muted">Aún no hay pedidos.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
