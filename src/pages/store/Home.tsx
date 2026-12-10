import { Link } from 'react-router-dom';
import { useProducts } from '../../hooks/useStore';
import { CATEGORIES } from '../../types';
import Garment from '../../components/Garment';
import ProductCard from '../../components/ProductCard';

export default function Home() {
  const products = useProducts().filter((p) => p.published);
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const latest = [...products].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  return (
    <>
      <section className="hero-lux">
        <img src="https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1800&q=85" alt="" onError={(e) => { e.currentTarget.hidden = true; }} />
        <div>
          <h1>Gravity</h1>
          <p>Prendas de corte limpio. Menos adorno, mejor caída.</p>
          <Link to="/catalogo" className="btn">Ver la colección</Link>
        </div>
      </section>

      <section className="section">
        <h2>Categorías</h2>
        <div className="cats">
          {CATEGORIES.map((c) => (
            <Link key={c} to={`/catalogo?categoria=${encodeURIComponent(c)}`} className="cat">
              <Garment category={c} color="Gris" />
              <span>{c}</span>
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section">
          <div className="sec-head"><h2>Destacados</h2><Link to="/catalogo">Ver todo</Link></div>
          <div className="grid">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      {latest.length > 0 && (
        <section className="section">
          <div className="sec-head"><h2>Novedades</h2><Link to="/catalogo">Ver todo</Link></div>
          <div className="grid">{latest.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </>
  );
}
