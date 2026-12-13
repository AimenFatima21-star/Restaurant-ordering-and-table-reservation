import { useState, useEffect } from 'react';
import api from '../services/api';

function OrderCard({ order }) {
  const items = order.items || [];

  return (
    <article
      style={{
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.6rem',
        backgroundColor: '#ffffff',
      }}
    >
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>Order #{order.id}</strong>
        <span
          style={{
            fontSize: '0.8rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            padding: '0.2rem 0.55rem',
            borderRadius: '999px',
            backgroundColor: '#e0f2fe',
            color: '#0369a1',
          }}
        >
          {order.status}
        </span>
      </header>

      <div style={{ fontSize: '0.85rem', color: '#475569' }}>
        Type: <strong style={{ textTransform: 'capitalize' }}>{order.order_type?.replace('_', ' ')}</strong>
        {order.table_number ? ` • Table #${order.table_number}` : ''}
      </div>

      {items.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.92rem' }}>
          {items.map((item, idx) => {
            const unitPrice = Number(item.unit_price ?? item.price ?? 0);
            return (
              <li key={item.id || idx}>
                {item.item_name || item.name} × {item.quantity} — Rs. {(unitPrice * item.quantity).toFixed(2)}
                {item.item_note && <em style={{ color: '#64748b' }}> ({item.item_note})</em>}
              </li>
            );
          })}
        </ul>
      )}

      {order.notes && (
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
          Kitchen Note: {order.notes}
        </p>
      )}

      <p style={{ margin: 0, fontWeight: 'bold', borderTop: '1px solid #f1f5f9', paddingTop: '0.5rem' }}>
        Total: Rs. {Number(order.total_amount || order.total || 0).toFixed(2)}
      </p>
    </article>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    try {
      setError('');
      const res = await api.get('/orders/my');
      setOrders(Array.isArray(res.data) ? res.data : res.data.orders || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <section aria-labelledby="my-orders-heading" style={{ padding: '1rem', maxWidth: '1000px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h1 id="my-orders-heading" style={{ margin: 0 }}>My Orders</h1>
        <button
          type="button"
          onClick={fetchOrders}
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: '6px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            cursor: 'pointer',
          }}
        >
          Refresh Status
        </button>
      </header>

      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}

      {loading ? (
        <p>Loading your orders...</p>
      ) : orders.length === 0 ? (
        <p>No orders placed yet. Visit the Menu to place an order.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1rem',
          }}
        >
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </section>
  );
}