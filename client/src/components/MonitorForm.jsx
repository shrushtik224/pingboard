import { useState } from 'react';
import api from '../api/axios';

const initial = { name: '', url: '', method: 'GET', expectedStatus: 200, intervalMin: 5 };

export default function MonitorForm({ onAdded }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/monitors', {
        ...form,
        expectedStatus: Number(form.expectedStatus),
        intervalMin: Number(form.intervalMin),
      });
      setForm(initial);
      onAdded();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add monitor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="panel form-row" onSubmit={onSubmit}>
      <input name="name" placeholder="Name" value={form.name} onChange={onChange} required />
      <input name="url" placeholder="https://example.com" value={form.url} onChange={onChange} required />
      <select name="method" value={form.method} onChange={onChange}>
        <option>GET</option>
        <option>HEAD</option>
      </select>
      <input name="expectedStatus" type="number" min="100" max="599" value={form.expectedStatus} onChange={onChange} title="Expected status code" />
      <select name="intervalMin" value={form.intervalMin} onChange={onChange}>
        <option value={1}>Every 1 min</option>
        <option value={5}>Every 5 min</option>
        <option value={10}>Every 10 min</option>
      </select>
      <button disabled={loading}>{loading ? 'Adding...' : 'Add monitor'}</button>
      {error && <div className="error full">{error}</div>}
    </form>
  );
}