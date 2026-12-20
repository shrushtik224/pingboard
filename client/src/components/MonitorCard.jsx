import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function MonitorCard({ monitor, onChanged }) {
  const [busy, setBusy] = useState(false);
  const status = monitor.lastStatus;

  const checkNow = async () => {
    setBusy(true);
    try { await api.post(`/monitors/${monitor._id}/check`); await onChanged(); }
    catch (err) { alert(err.response?.data?.message || 'Check failed'); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${monitor.name}"?`)) return;
    try { await api.delete(`/monitors/${monitor._id}`); await onChanged(); }
    catch (err) { alert(err.response?.data?.message || 'Delete failed'); }
  };

  return (
    <div className="panel monitor">
      <div className="monitor-head">
        <span className={`badge ${status}`}>{status.toUpperCase()}</span>
        <Link to={`/monitors/${monitor._id}`} className="monitor-name">{monitor.name}</Link>
      </div>
      <div className="muted url">{monitor.url}</div>
      <div className="muted">
        {monitor.lastResponseTime != null ? `${monitor.lastResponseTime} ms` : 'Waiting for first check...'}
        {' · every '}{monitor.intervalMin} min
      </div>
      <div className="actions">
        <button className="secondary" onClick={checkNow} disabled={busy}>{busy ? 'Checking...' : 'Check now'}</button>
        <button className="danger" onClick={remove}>Delete</button>
      </div>
    </div>
  );
}