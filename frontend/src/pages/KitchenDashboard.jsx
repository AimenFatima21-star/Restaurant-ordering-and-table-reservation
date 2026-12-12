import { useState, useEffect } from 'react';
import api from '../services/api';

function KitchenTicket({ order, onAdvanceStatus }) {
  const nextStatus = order.status === 'pending' ? 'preparing' : 'ready';
  const actionLabel = order.status === 'pending' ? 'Start Preparing' : 'Mark Ready';

  return (
    <article
      style={{
        border: '1px solid #d1d5db',
        borderRadius: '8px',
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.6rem',
        backgroundColor: '#ffffff',
      }}
    >
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <strong>Ticket #{order.id}</strong>
        <span style={{ textTransform: 'capitalize' }}>{order.status}</span>
      </header>

      <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
        {(order.items || []).map((item, idx) => (
          <li key={item.id || idx}>
            <strong>{item.quantity}x</strong> {item.name || item.item_name}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => onAdvanceStatus(order.id, nextStatus)}
        style={{ marginTop: 'auto', padding: '0.55rem', cursor: 'pointer' }}
      >
        {actionLabel}
      </button>
    </article>
  );
}

export default function KitchenDashboard() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTickets = async () => {
    try {
      setError('');
      const res = await api.get('/orders');
      const allOrders = Array.isArray(res.data) ? res.data : res.data.orders || [];
      setTickets(allOrders.filter((o) => o.status === 'pending' || o.status === 'preparing'));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load kitchen queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleAdvance = async (orderId, nextStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      await loadTickets();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update ticket status.');
    }
  };

  return (
    <section aria-labelledby="kitchen-heading" style={{ padding: '1rem', maxWidth: '1100px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h1 id="kitchen-heading" style={{ margin: 0 }}>Kitchen Order Queue</h1>
        <button type="button" onClick={loadTickets} style={{ padding: '0.45rem 0.9rem', cursor: 'pointer' }}>
          Refresh Queue
        </button>
      </header>

      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}

      {loading ? (
        <p>Loading kitchen tickets...</p>
      ) : tickets.length === 0 ? (
        <p>All caught up! No pending or preparing orders.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1rem',
          }}
        >
          {tickets.map((ticket) => (
            <KitchenTicket key={ticket.id} order={ticket} onAdvanceStatus={handleAdvance} />
          ))}
        </div>
      )}
    </section>
  );
}