import { Fragment, useState } from 'react';
import { useOrders } from '../../hooks/useStore';
import { updateOrderStatus } from '../../services/db';
import { ALL_STATUSES, ORDER_FLOW, type OrderStatus } from '../../types';
import { dateTime, money } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';

export default function Orders() {
  const orders = useOrders();
  const [filter, setFilter] = useState<OrderStatus | ''>('');
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState('');
  const shown = orders.filter((o) => !filter || o.status === filter);

  const change = async (code: string, status: OrderStatus) => {
    const r = await updateOrderStatus(code, status);
    setError(r.ok ? '' : r.error);
  };

  return (
    <>
      <div className="a-head">
        <h1 className="a-title">Pedidos</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value as OrderStatus | '')} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          {ALL_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error && <p className="err-msg" role="alert">{error}</p>}
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>Código</th><th>Cliente</th><th>Fecha</th><th className="r">Total</th><th>Estado</th><th /></tr></thead>
          <tbody>
            {shown.map((o) => {
              const closed = o.status === 'Entregado' || o.status === 'Cancelado';
              return (
                <Fragment key={o.code}>
                  <tr>
                    <td><b>{o.code}</b></td><td>{o.customerName}</td><td>{dateTime(o.createdAt)}</td>
                    <td className="r">{money(o.total)}</td><td><StatusBadge status={o.status} /></td>
                    <td className="actions"><button className="btn sm" onClick={() => setOpen(open === o.code ? null : o.code)}>{open === o.code ? 'Ocultar' : 'Detalle'}</button></td>
                  </tr>
                  {open === o.code && (
                    <tr className="detail-row">
                      <td colSpan={6}>
                        <div className="order-detail">
                          <div>
                            <p><b>{o.customerName}</b> · {o.phone}</p>
                            <p>{o.address}</p>
                            {o.notes && <p className="muted">“{o.notes}”</p>}
                          </div>
                          <ul className="plain-list">
                            {o.items.map((i) => (
                              <li key={`${i.productId}|${i.size}|${i.color}`}><span>{i.qty} × {i.name} · {i.size} · {i.color}</span><span>{money(i.price * i.qty)}</span></li>
                            ))}
                            <li className="total"><span>Total</span><span>{money(o.total)}</span></li>
                          </ul>
                          <div className="status-box">
                            {closed ? <p className="muted">Pedido cerrado. No admite cambios.</p> : (
                              <>
                                <label>Estado
                                  <select value={o.status} onChange={(e) => change(o.code, e.target.value as OrderStatus)}>
                                    {ORDER_FLOW.map((s) => <option key={s}>{s}</option>)}
                                  </select>
                                </label>
                                <button className="btn danger" onClick={() => change(o.code, 'Cancelado')}>Cancelar pedido</button>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {shown.length === 0 && <tr><td colSpan={6} className="muted">No hay pedidos con este estado.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
