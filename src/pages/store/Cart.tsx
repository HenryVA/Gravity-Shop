import CatalogStatus from '../../components/CatalogStatus';
import { usePrunedCatalog } from '../../hooks/usePrunedCatalog';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useCart } from '../../hooks/useStore';
import { removeFromCart, setCartQty } from '../../services/db';
import { money, variantStock } from '../../utils/format';
import ProductImage from '../../components/ProductImage';

export default function Cart() {
  const cart = useCart();
  const { products, loading, error, removed } = usePrunedCatalog();
  const lines = cart.flatMap((c) => {
    const p = products.find((x) => x.id === c.productId);
    return p ? [{ ...c, product: p }] : [];
  });
  const total = lines.reduce((s, l) => s + l.product.price * l.qty, 0);

  if (loading || error) return <CatalogStatus error={error} />;
  if (lines.length === 0) {
    return (
      <section className="section">
        <h1 className="page-title">Carrito</h1>
      {removed && <p className="err-msg" role="status">Quitamos de tu carrito prendas que ya no están disponibles.</p>}
        <p className="empty">Tu carrito está vacío. Elige una prenda del catálogo para empezar.</p>
        <Link to="/catalogo" className="btn primary">Ver catálogo</Link>
      </section>
    );
  }
  return (
    <section className="section cart">
      <h1 className="page-title">Carrito</h1>
      {removed && <p className="err-msg" role="status">Quitamos de tu carrito prendas que ya no están disponibles.</p>}
      <div className="cart-grid">
        <div className="cart-lines">
          {lines.map((l) => (
            <div className="cart-line" key={`${l.productId}|${l.size}|${l.color}`}>
              <ProductImage product={l.product} color={l.color} />
              <div className="cl-info">
                <Link to={`/producto/${l.productId}`}><strong>{l.product.name}</strong></Link>
                <span className="muted small">Talla {l.size} · {l.color}</span>
                <span>{money(l.product.price)}</span>
                <div className="qty">
                  <button onClick={() => setCartQty(l, l.qty - 1)} aria-label="Menos">−</button>
                  <span>{l.qty}</span>
                  <button onClick={() => setCartQty(l, l.qty + 1)} disabled={l.qty >= variantStock(l.product, l.size, l.color)} aria-label="Más">+</button>
                </div>
              </div>
              <div className="cl-end">
                <strong>{money(l.product.price * l.qty)}</strong>
                <button className="icon-btn" onClick={() => removeFromCart(l)} aria-label="Eliminar"><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
        </div>
        <aside className="summary">
          <h3>Resumen</h3>
          {lines.map((l) => (
            <div className="sum-row" key={`${l.productId}|${l.size}|${l.color}`}>
              <span>{l.qty} × {l.product.name}</span><span>{money(l.product.price * l.qty)}</span>
            </div>
          ))}
          <div className="sum-row total"><span>Total</span><span>{money(total)}</span></div>
          <Link to="/pedido" className="btn primary wide">Hacer pedido</Link>
        </aside>
      </div>
    </section>
  );
}
