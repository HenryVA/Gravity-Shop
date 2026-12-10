import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Boxes, ClipboardList, LayoutDashboard, LogOut, Receipt, Shirt, Store } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';

const LINKS = [
  { to: '/admin', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/admin/productos', label: 'Productos', icon: Shirt },
  { to: '/admin/inventario', label: 'Inventario', icon: Boxes },
  { to: '/admin/pedidos', label: 'Pedidos', icon: ClipboardList },
  { to: '/admin/ventas', label: 'Ventas', icon: Receipt },
];

export default function AdminLayout() {
  const { loading, isAdmin, email, signOut } = useAuth();
  const navigate = useNavigate();
  if (loading) return <div className="login"><div className="form login-card">Verificando permisos…</div></div>;
  if (!isAdmin) return <Navigate to="/admin/login" replace />;
  return (
    <div className="admin">
      <aside className="sidebar">
        <div className="logo">GRAVITY<span>ADMIN</span></div>
        <nav>{LINKS.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
        <div className="side-foot">
          <a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer"><Store size={18} /><span>Ver tienda</span></a>
          <small className="muted">{email}</small>
          <button onClick={async () => { await signOut(); navigate('/admin/login'); }}><LogOut size={18} /><span>Cerrar sesión</span></button>
        </div>
      </aside>
      <section className="a-main"><Outlet /></section>
    </div>
  );
}
