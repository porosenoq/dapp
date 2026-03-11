import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const submit = async (e) => {
    e?.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.response?.data?.message || 'Грешка при вход');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: 'var(--bg)' }}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '40px 36px', maxWidth: 400, width: '100%', boxShadow: 'var(--shadow-md)' }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 700, marginBottom: 6, letterSpacing: '-0.03em' }}>
          Ops<span style={{ color: 'var(--accent)' }}>Desk</span>
        </div>
        <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 28 }}>
          Система за управление на операции — Влезте в профила си
        </div>
        {error && (
          <div style={{ background: 'var(--red-bg)', border: '1px solid #fecaca', color: 'var(--red)', fontSize: 13, padding: '10px 14px', borderRadius: 'var(--r-sm)', marginBottom: 16 }}>
            {error}
          </div>
        )}
        <div className="fg">
          <label className="fl">Потребителско име</label>
          <input className="fi" value={username} onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Въведете потребителско име" autoComplete="username"/>
        </div>
        <div className="fg">
          <label className="fl">Парола</label>
          <input className="fi" type="password" value={password} onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Въведете парола" autoComplete="current-password"/>
        </div>
        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
          onClick={submit} disabled={loading}>
          {loading ? 'Зареждане...' : 'Вход →'}
        </button>
        <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text3)', textAlign: 'center' }}>
          Администратор: <span className="mono" style={{ color: 'var(--text2)' }}>admin / admin123</span>
        </div>
      </div>
    </div>
  );
}
