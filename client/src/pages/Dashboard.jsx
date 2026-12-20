import { useEffect, useState, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import MonitorForm from '../components/MonitorForm';
import MonitorCard from '../components/MonitorCard';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/monitors');
      setMonitors(data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load monitors. Is the server running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);   // auto-refresh every 30s
    return () => clearInterval(id);
  }, [load]);

  const onAdded = () => { load(); setTimeout(load, 3000); };  // first check runs in background

  const up = monitors.filter((m) => m.lastStatus === 'up').length;
  const down = monitors.filter((m) => m.lastStatus === 'down').length;

  return (
    <div className="container">
      <header className="topbar">
        <h2>PingBoard</h2>
        <div>
          <span className="muted">{user.name}</span>{' '}
          <button className="secondary" onClick={logout}>Logout</button>
        </div>
      </header>

      <div className="summary">
        <div className="panel"><div className="muted">Total</div><b>{monitors.length}</b></div>
        <div className="panel"><div className="muted">Up</div><b className="up-text">{up}</b></div>
        <div className="panel"><div className="muted">Down</div><b className="down-text">{down}</b></div>
      </div>

      <MonitorForm onAdded={onAdded} />

      {error && <div className="error">{error}</div>}
      {loading ? <p className="muted">Loading...</p> :
        monitors.length === 0 ? <p className="muted">No monitors yet. Add one above.</p> :
        <div className="grid">
          {monitors.map((m) => <MonitorCard key={m._id} monitor={m} onChanged={load} />)}
        </div>}
    </div>
  );
}