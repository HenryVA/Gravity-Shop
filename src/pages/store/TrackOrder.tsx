import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOrders } from '../../hooks/useStore';
import { findOrder } from '../../services/db';
import { isSupabaseConfigured } from '../../lib/supabase';
import { trackRemoteOrder } from '../../services/ordersRemote';
import type { Order } from '../../types';
import { dateTime, money } from '../../utils/format';
import { ORDER_FLOW } from '../../types';
import StatusBadge from '../../components/StatusBadge';

export default function TrackOrder() {
  const orders = useOrders();
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('codigo') ?? '');
  const [phone, setPhone] = useState('');
  const [query, setQuery] = useState<{ code: string; phone: string } | null>(null);
  const [remoteOrder,setRemoteOrder] = useState<Order|null|undefined>(undefined);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const order = isSupabaseConfigured ? remoteOrder : (query ? findOrder(orders, query.code, query.phone) : undefined);

  return (
    <section className="section narrow">
      <h1 className="page-title">Consultar pedido</h1>
      <form className="form" onSubmit={async (e) => { e.preventDefault(); setQuery({ code, phone }); setError(''); if(isSupabaseConfigured){setLoading(true);setRemoteOrder(undefined);try{setRemoteOrder(await trackRemoteOrder(code,phone));}catch(err){setError(err instanceof Error?err.message:'No se pudo consultar el pedido.');}finally{setLoading(false);}} }}>
        <label>Código de pedido<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="GS-XXXXXX" /></label>
        <label>Celular registrado<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" /></label>
        <button className="btn primary" type="submit">Consultar</button>
      </form>
      {loading && <p className="muted">Consultando pedido…</p>}
      {error && <p className="err-msg" role="alert">{error}</p>}
      {query && !loading && !error && order === null && <p className="err-msg" role="alert">No encontramos un pedido con ese código y celular. Revisa los datos e inténtalo de nuevo.</p>}
      {query && !isSupabaseConfigured && !order && <p className="err-msg" role="alert">No encontramos un pedido con ese código y celular. Revisa los datos e inténtalo de nuevo.</p>}
      {order && (
        <div className="track">
          <div className="track-head">
            <div><span className="muted small">Pedido</span><h2>{order.code}</h2></div>
            <StatusBadge status={order.status} />
          </div>
          {order.status === 'Cancelado' ? (
            <p className="err-msg">Este pedido fue cancelado.</p>
          ) : (
            <ol className="steps">
              {ORDER_FLOW.map((s, i) => (
                <li key={s} className={i <= ORDER_FLOW.indexOf(order.status as (typeof ORDER_FLOW)[number]) ? 'done' : ''}>{s}</li>
              ))}
            </ol>
          )}
          <p className="muted small">Registrado el {dateTime(order.createdAt)} · Entrega: {order.address}</p>
          <table className="table plain">
            <tbody>
              {order.items.map((i) => (
                <tr key={`${i.productId}|${i.size}|${i.color}`}>
                  <td>{i.qty} × {i.name}<br /><span className="muted small">Talla {i.size} · {i.color}</span></td>
                  <td className="r">{money(i.price * i.qty)}</td>
                </tr>
              ))}
              <tr><td><b>Total</b></td><td className="r"><b>{money(order.total)}</b></td></tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
