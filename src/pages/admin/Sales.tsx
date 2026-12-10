import { useOrders } from '../../hooks/useStore';
import { dateTime, money, saleCode } from '../../utils/format';

/** Las ventas se derivan de los pedidos entregados: no se guardan aparte, así nunca se duplican. */
export default function Sales() {
  const sales = useOrders().filter((o) => o.status === 'Entregado');
  const total = sales.reduce((s, o) => s + o.total, 0);
  return (
    <>
      <div className="a-head">
        <h1 className="a-title">Ventas</h1>
        <div className="kpi inline"><span className="muted small">Total vendido</span><strong>{money(total)}</strong></div>
      </div>
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>Código de venta</th><th>Fecha de entrega</th><th>Cliente</th><th className="r">Importe</th><th>Estado</th></tr></thead>
          <tbody>
            {sales.map((o) => (
              <tr key={o.code}><td><b>{saleCode(o.code)}</b></td><td>{dateTime(o.deliveredAt ?? o.createdAt)}</td><td>{o.customerName}</td><td className="r">{money(o.total)}</td><td><span className="badge st-entregado">Completada</span></td></tr>
            ))}
            {sales.length === 0 && <tr><td colSpan={5} className="muted">Todavía no hay ventas. Se registran cuando un pedido pasa a Entregado.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
