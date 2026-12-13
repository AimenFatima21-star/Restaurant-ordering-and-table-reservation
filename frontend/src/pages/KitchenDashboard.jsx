
import { useState, useEffect } from 'react';
import api from '../services/api';

const columns = [
  { status: 'new', title: 'New', next: 'preparing', button: 'Start Preparing' },
  { status: 'preparing', title: 'Preparing', next: 'ready', button: 'Mark Ready' },
  { status: 'ready', title: 'Ready' },
];

export default function KitchenDashboard() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders');
      setOrders(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load orders');
    }
  };

  // polling: load now, then every 5 seconds
  useEffect(() => {
    fetchOrders();
    const timer = setInterval(fetchOrders, 5000);
    return () => clearInterval(timer); // stop when leaving the page
  }, []);

  const advance = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      fetchOrders();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update order');
    }
  };

  return (
    <section style={{ padding: '1rem', maxWidth: 1100, margin: '0 auto' }}>
      <h1>Kitchen Screen</h1>
      {error && <p role="alert">{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
        {columns.map((col) => {
          const list = orders.filter((o) => o.status === col.status);
          return (
            <div key={col.status}>
              <h2>{col.title} ({list.length})</h2>
              {list.map((o) => (
                <article key={o.id} style={{ border: '1px solid #ccc', borderRadius: 8, padding: '1rem', marginBottom: '1rem', background: '#fff' }}>
                  <strong>Order #{o.id}</strong> - {o.table_number ? `Table ${o.table_number}` : 'Takeaway'}
                  <ul>
                    {o.items.map((i) => (
                      <li key={i.id}>{i.quantity}x {i.name} {i.item_note && `(${i.item_note})`}</li>
                    ))}
                  </ul>
                                    <p>Ordered at: {new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  {o.notes && <p>Note: {o.notes}</p>}
                  {col.next && <button type="button" onClick={() => advance(o.id, col.next)}>{col.button}</button>}
                </article>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}