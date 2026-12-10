import CatalogStatus from '../../components/CatalogStatus';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../../hooks/useStore';
import { addToCart } from '../../services/db';
import { colorHex, colorsOf, money, sizesOf, variantStock } from '../../utils/format';
import ProductImage from '../../components/ProductImage';

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { products, loading, error } = useCatalog();
  const product = products.find((p) => p.id === id && p.published);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (loading || error) return <CatalogStatus error={error} />;
  if (!product) {
    return (
      <section className="section">
        <p className="empty">Esta prenda no está disponible.</p>
        <Link to="/catalogo" className="btn">Volver al catálogo</Link>
      </section>
    );
  }

  const sizes = sizesOf(product);
  const colors = colorsOf(product);
  const chosen = size && color;
  const stock = chosen ? variantStock(product, size, color) : null;

  const add = () => {
    if (!chosen) return setMsg({ ok: false, text: 'Elige una talla y un color.' });
    const r = addToCart({ productId: product.id, size, color, qty });
    setMsg(r.ok ? { ok: true, text: 'Agregado al carrito.' } : { ok: false, text: r.error });
  };

  return (
    <section className="section detail">
      <div className="gallery">
        <ProductImage product={product} src={product.images[photo]} color={color || undefined} />
        {product.images.length > 1 && (
          <div className="thumbs">
            {product.images.map((u, i) => (
              <button key={u + i} className={i === photo ? 'on' : ''} onClick={() => setPhoto(i)} aria-label={`Foto ${i + 1}`}>
                <img src={u} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="info">
        <Link to={`/catalogo?categoria=${encodeURIComponent(product.category)}`} className="muted small">{product.category}</Link>
        <h1>{product.name}</h1>
        <p className="price">{money(product.price)}</p>
        <p className="desc">{product.description}</p>

        <h4>Talla</h4>
        <div className="opts">
          {sizes.map((s) => (
            <button key={s} className={size === s ? 'on' : ''} onClick={() => { setSize(s); setMsg(null); setQty(1); }}>{s}</button>
          ))}
        </div>
        <h4>Color {color && <span className="muted">· {color}</span>}</h4>
        <div className="opts">
          {colors.map((c) => (
            <button key={c} className={`swatch ${color === c ? 'on' : ''}`} title={c} aria-label={c} style={{ background: colorHex(c) }} onClick={() => { setColor(c); setMsg(null); setQty(1); }} />
          ))}
        </div>
        <h4>Cantidad</h4>
        <div className="qty">
          <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Menos">−</button>
          <span>{qty}</span>
          <button onClick={() => setQty(Math.min(Math.max(stock ?? 1, 1), qty + 1))} aria-label="Más">+</button>
        </div>
        {stock !== null && (
          <p className={`avail ${stock === 0 ? 'out' : stock <= 3 ? 'low' : 'in'}`}>
            {stock === 0 ? 'Agotado en esta talla y color' : stock <= 3 ? `Quedan ${stock} unidades` : 'Disponible'}
          </p>
        )}
        <button className="btn primary wide" onClick={add} disabled={stock === 0}>Agregar al carrito</button>
        {msg && (
          <p className={msg.ok ? 'ok-msg' : 'err-msg'} role="status">
            {msg.text} {msg.ok && <Link to="/carrito">Ver carrito</Link>}
          </p>
        )}
      </div>
    </section>
  );
}
