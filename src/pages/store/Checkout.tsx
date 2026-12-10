import CatalogStatus from '../../components/CatalogStatus';
import { usePrunedCatalog } from '../../hooks/usePrunedCatalog';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../hooks/useStore';
import { createOrder } from '../../services/db';
import { money } from '../../utils/format';
import type { Order } from '../../types';

export default function Checkout() {
  const cart = useCart();
  const { products, loading, error: catalogError, removed } = usePrunedCatalog();
  const [form, setForm] = useState({ customerName: '', phone: '', address: '', notes: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState<Order | null>(null);
  const [busy,setBusy] = useState(false);

  const total = cart.reduce((s, c) => s + (products.find((p) => p.id === c.productId)?.price ?? 0) * c.qty, 0);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  if ((loading || catalogError) && !done) return <CatalogStatus error={catalogError} />;
  if (done) {
    return (
      <section className="section narrow">
        <h1 className="page-title">Pedido registrado</h1>
        <div className="code-box">
          <span className="muted small">Tu código de pedido</span>
          <strong>{done.code}</strong>
        </div>
        <p>Total: <b>{money(done.total)}</b>. Guarda tu código: con él y tu celular puedes ver el estado de tu pedido.</p>
        <div className="hero-cta">
          <Link to={`/consulta?codigo=${done.code}`} className="btn primary">Consultar mi pedido</Link>
          <Link to="/catalogo" className="btn">Seguir comprando</Link>
        </div>
      </section>
    );
  }
  if (cart.length === 0) {
    return (
      <section className="section">
        <h1 className="page-title">Hacer pedido</h1>
      {removed && <p className="err-msg" role="status">Quitamos de tu carrito prendas que ya no están disponibles.</p>}
        <p className="empty">Tu carrito está vacío.</p>
        <Link to="/catalogo" className="btn primary">Ver catálogo</Link>
      </section>
    );
  }
  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault(); if(busy) return; setBusy(true); setError('');
    const r = await createOrder(form, cart);
    if (r.ok) setDone(r.data); else setError(r.error);
    setBusy(false);
  };
  return (
    <section className="section narrow">
      <h1 className="page-title">Hacer pedido</h1>
      {removed && <p className="err-msg" role="status">Quitamos de tu carrito prendas que ya no están disponibles.</p>}
      <form className="form" onSubmit={submit} noValidate>
        <label>Nombre completo<input value={form.customerName} onChange={set('customerName')} autoComplete="name" /></label>
        <label>Celular<input value={form.phone} onChange={set('phone')} inputMode="numeric" placeholder="9 dígitos" autoComplete="tel" /></label>
        <label>Dirección o lugar de entrega<input value={form.address} onChange={set('address')} autoComplete="street-address" /></label>
        <label>Observaciones (opcional)<textarea value={form.notes} onChange={set('notes')} rows={3} /></label>
        <div className="sum-row total"><span>{cart.reduce((s, c) => s + c.qty, 0)} prendas</span><span>{money(total)}</span></div>
        {error && <p className="err-msg" role="alert">{error}</p>}
        <div className="hero-cta">
          <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Registrando…' : 'Confirmar pedido'}</button>
          <Link to="/carrito" className="btn">Volver al carrito</Link>
        </div>
      </form>
    </section>
  );
}
