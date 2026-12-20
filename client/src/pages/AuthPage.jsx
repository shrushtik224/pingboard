import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="card" onSubmit={onSubmit}>
        <h1>PingBoard</h1>
        <p className="muted">{isLogin ? 'Log in to your monitors' : 'Create your account'}</p>
        {!isLogin && <input name="name" placeholder="Name" value={form.name} onChange={onChange} required />}
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={onChange} required />
        <input name="password" type="password" placeholder="Password (min 6)" value={form.password} onChange={onChange} required minLength={6} />
        {error && <div className="error">{error}</div>}
        <button disabled={loading}>{loading ? 'Please wait...' : isLogin ? 'Log in' : 'Register'}</button>
        <p className="muted link" onClick={() => { setIsLogin(!isLogin); setError(''); }}>
          {isLogin ? "No account? Register" : 'Have an account? Log in'}
        </p>
      </form>
    </div>
  );
}