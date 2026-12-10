import { Link } from 'react-router-dom';
import { useProducts } from '../../hooks/useStore';
import { CATEGORIES } from '../../types';
import Garment from '../../components/Garment';
import ProductCard from '../../components/ProductCard';

const Hanger = () => (
  <svg viewBox="0 0 100 34" className="hanger" aria-hidden="true">
    <path d="M50 3 a5 5 0 1 1 5 5 L50 14 L8 30 H92 L50 14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
  </svg>
);

export default function Home() {
  const products = useProducts().filter((p) => p.published);
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const latest = [...products].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>Prendas que caen bien.</h1>
          <p>Polos, camisas, pantalones, casacas y vestidos de corte limpio. Elige tu talla, haz tu pedido y sigue su estado con tu código.</p>
          <div className="hero-cta">
            <Link to="/catalogo" className="btn primary">Ver catálogo</Link>
            <Link to="/consulta" className="btn">Consultar mi pedido</Link>
          </div>
        </div>
        <div className="rail" aria-hidden="true">
          <div className="rail-bar" />
          <div className="hang h1"><Hanger /><Garment category="Casacas" color="Oliva" /></div>
          <div className="hang h2"><Hanger /><Garment category="Camisas" color="Celeste" /></div>
          <div className="hang h3"><Hanger /><Garment category="Vestidos" color="Vino" /></div>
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
