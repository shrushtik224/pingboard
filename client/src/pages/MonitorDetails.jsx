import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../api/axios';

export default function MonitorDetails() {
  const { id } = useParams();
  const [monitor, setMonitor] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [list, s] = await Promise.all([api.get('/monitors'), api.get(`/monitors/${id}/stats`)]);
        setMonitor(list.data.find((m) => m._id === id) || null);
        setStats(s.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load details');
      }
    };
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [id]);

  if (error) return <div className="container"><Link to="/">← Back</Link><div className="error">{error}</div></div>;
  if (!stats) return <div className="container"><p className="muted">Loading...</p></div>;

  const chartData = stats.history.map((h) => ({
    time: new Date(h.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ms: h.responseTime,
  }));

  return (
    <div className="container">
      <Link to="/">← Back</Link>
      <h2>{monitor?.name || 'Monitor'}</h2>
      <div className="muted">{monitor?.url}</div>

      <div className="summary">
        <div className="panel"><div className="muted">Uptime (24h)</div><b>{stats.uptime24h ?? '—'}{stats.uptime24h != null && '%'}</b></div>
        <div className="panel"><div className="muted">Avg response</div><b>{stats.avgResponse ?? '—'}{stats.avgResponse != null && ' ms'}</b></div>
        <div className="panel"><div className="muted">Checks (24h)</div><b>{stats.history.length}</b></div>
      </div>

      <div className="panel" style={{ height: 300 }}>
        {chartData.length === 0 ? <p className="muted">No data yet.</p> :
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
              <XAxis dataKey="time" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" unit=" ms" />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none' }} />
              <Line type="monotone" dataKey="ms" stroke="#6366f1" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>}
      </div>

      <h3>Incidents</h3>
      {stats.incidents.length === 0 ? <p className="muted">No incidents.</p> :
        <div className="panel">
          {stats.incidents.map((i) => (
            <div key={i._id} className="incident">
              <b className={i.resolvedAt ? 'up-text' : 'down-text'}>{i.resolvedAt ? 'Resolved' : 'Ongoing'}</b>
              <span> · started {new Date(i.startedAt).toLocaleString()}</span>
              {i.resolvedAt && <span> · resolved {new Date(i.resolvedAt).toLocaleString()}</span>}
              <div className="muted">{i.cause}</div>
            </div>
          ))}
        </div>}
    </div>
  );
}