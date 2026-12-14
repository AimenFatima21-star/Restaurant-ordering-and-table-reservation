
import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Reservations() {
  const [form, setForm] = useState({ date: '', time: '', size: 2 });
  const [tables, setTables] = useState(null);
  const [list, setList] = useState([]);
  const [message, setMessage] = useState('');

  const showError = (err) => setMessage(err.response?.data?.error || 'Something went wrong');

  const loadList = () => api.get('/reservations').then((res) => setList(res.data)).catch(showError);

  useEffect(() => { loadList(); }, []);

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setTables(null); // old results are no longer valid
  };

  const search = async (e) => {
    e.preventDefault();
    setMessage('');
    if (!form.date || !form.time) return setMessage('Select date and time');
    if (new Date(`${form.date}T${form.time}`) <= new Date()) return setMessage('Choose a future date and time');
    if (form.time > '22:00') return setMessage('Last booking is at 22:00');
    if (form.size < 1 || form.size > 8) return setMessage('Party size must be 1 to 8');
    try {
      const res = await api.get('/tables/available', { params: form });
      setTables(res.data);
    } catch (err) { showError(err); }
  };

  const book = async (tableId) => {
    try {
      await api.post('/reservations', {
        table_id: tableId,
        reservation_date: form.date,
        start_time: form.time,
        party_size: Number(form.size),
      });
      setMessage('Table booked!');
      setTables(null);
      loadList();
    } catch (err) { showError(err); }
  };

  const cancel = async (id) => {
        if (!window.confirm('Cancel this reservation?')) return;
    try {
      await api.put(`/reservations/${id}/cancel`);
      setMessage('Reservation cancelled');
      setTables(null);
      loadList();
    } catch (err) { showError(err); }
  };

  return (
    <section style={{ padding: '1rem', maxWidth: 900, margin: '0 auto' }}>
      <h1>Reserve a Table</h1>

      <form onSubmit={search} noValidate style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
        <label>Date <input type="date" min={new Date().toLocaleDateString('en-CA')} name="date" value={form.date} onChange={change} /></label>
        <label>Time <input type="time" name="time" value={form.time} onChange={change} /></label>
        <label>Guests <input type="number" name="size" min="1" max="8" value={form.size} onChange={change} /></label>
        <button type="submit">Find tables</button>
      </form>

      {message && <p role="alert">{message}</p>}

      {tables && (tables.length === 0 ? <p>No table free for this time.</p> : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
          {tables.map((t) => (
            <button key={t.id} type="button" onClick={() => book(t.id)}>
              Book table {t.table_number} ({t.capacity} seats)
            </button>
          ))}
        </div>
      ))}

      <h2>My Reservations</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr><th>Date</th><th>Time</th><th>Table</th><th>Guests</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id}>
                <td>{r.reservation_date}</td>
                <td>{r.start_time.slice(0, 5)} - {r.end_time.slice(0, 5)}</td>
                <td>{r.table_number}</td>
                <td>{r.party_size}</td>
                <td>{r.status}</td>
                <td>{r.status === 'booked' && <button type="button" onClick={() => cancel(r.id)}>Cancel</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}