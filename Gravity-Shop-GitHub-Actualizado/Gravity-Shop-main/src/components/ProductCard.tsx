import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { colorHex, colorsOf, money, sizesOf, totalStock } from '../utils/format';
import ProductImage from './ProductImage';

export default function ProductCard({ product }: { product: Product }) {
  const stock = totalStock(product);
  const label = stock === 0 ? 'Agotado' : stock <= 5 ? 'Últimas unidades' : 'Disponible';
  return (
    <Link to={`/producto/${product.id}`} className="pcard">
      <ProductImage product={product} />
      <div className="pcard-body">
        <span className="muted small">{product.category}</span>
        <h3>{product.name}</h3>
        <div className="pcard-row">
          <strong>{money(product.price)}</strong>
          <span className={`avail ${stock === 0 ? 'out' : stock <= 5 ? 'low' : 'in'}`}>{label}</span>
        </div>
        <div className="pcard-row">
          <span className="muted small">{sizesOf(product).join(' · ')}</span>
          <span className="dots">
            {colorsOf(product).map((c) => (
              <i key={c} title={c} style={{ background: colorHex(c) }} />
            ))}
          </span>
        </div>
      </div>
    </Link>
  );
}
