import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../hooks/useStore';

export default function StoreLayout() {
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const count = cart.reduce((s, c) => s + c.qty, 0);
  const close = () => setOpen(false);
  return (
    <div className="store">
      <header className="s-header">
        <Link to="/" className="logo" onClick={close}>GRAVITY<span>SHOP</span></Link>
        <nav className={open ? 'open' : ''}>
          <NavLink to="/" end onClick={close}>Inicio</NavLink>
          <NavLink to="/catalogo" onClick={close}>Catálogo</NavLink>
          <NavLink to="/consulta" onClick={close}>Mi pedido</NavLink>
        </nav>
        <Link to="/carrito" className="cart-link" aria-label={`Carrito, ${count} productos`} onClick={close}>
          <ShoppingBag size={22} />
          {count > 0 && <b>{count}</b>}
        </Link>
        <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Abrir menú">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>
      <main><Outlet /></main>
      <footer className="s-footer">
        <div>
          <div className="logo">GRAVITY<span>SHOP</span></div>
          <p className="muted">Ropa de corte limpio para el día a día.</p>
        </div>
        <div>
          <Link to="/catalogo">Catálogo</Link>
          <Link to="/consulta">Consultar un pedido</Link>
        </div>
      </footer>
    </div>
  );
}
