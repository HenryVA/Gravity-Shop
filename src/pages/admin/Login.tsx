import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';

export default function Login() {
  const { isAdmin, loading, configured, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <div className="login"><div className="form login-card">Verificando sesión…</div></div>;
  if (isAdmin) return <Navigate to="/admin" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const result = await signIn(email, password);
    setBusy(false);
    if (result.error) setError(result.error);
    else navigate('/admin', { replace: true });
  }

  return (
    <div className="login">
      <form className="form login-card" onSubmit={handleSubmit}>
        <div className="logo">GRAVITY<span>ADMIN</span></div>
        <h1>Iniciar sesión</h1>
        {!configured && <p className="err-msg">La conexión con Supabase aún no está configurada. Completa el archivo .env.local.</p>}
        <label>Correo<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
        <label>Contraseña<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {error && <p className="err-msg" role="alert">{error}</p>}
        <button className="btn primary wide" type="submit" disabled={busy || !configured}>{busy ? 'Verificando…' : 'Entrar'}</button>
        <p className="muted small">Acceso exclusivo para cuentas con rol de administrador.</p>
        <Link to="/" className="muted small">Volver a la tienda</Link>
      </form>
    </div>
  );
}
