import { useState, useEffect } from 'react';
import api from '../services/api';

function TableTile({ table, onToggleStatus }) {
  const isAvailable = table.status === 'available';

  return (
    <article
      style={{
        border: '1px solid #d1d5db',
        borderRadius: '8px',
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        backgroundColor: '#ffffff',
      }}
    >
      <strong>Table #{table.table_number || table.id}</strong>
      <span>Capacity: {table.capacity} seats</span>
      <span>Status: {table.status}</span>
      <button
        type="button"
        onClick={() => onToggleStatus(table.id, isAvailable ? 'occupied' : 'available')}
        style={{ padding: '0.45rem', cursor: 'pointer' }}
      >
        Mark {isAvailable ? 'Occupied' : 'Available'}
      </button>
    </article>
  );
}

export default function WaiterDashboard() {
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setError('');
      const [tablesRes, ordersRes] = await Promise.all([
        api.get('/tables'),
        api.get('/orders'),
      ]);
      setTables(Array.isArray(tablesRes.data) ? tablesRes.data : tablesRes.data.tables || []);
      const allOrders = Array.isArray(ordersRes.data) ? ordersRes.data : ordersRes.data.orders || [];
      setOrders(allOrders.filter((o) => o.status !== 'served' && o.status !== 'cancelled'));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load waiter dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleTable = async (tableId, nextStatus) => {
    try {
      await api.patch(`/tables/${tableId}`, { status: nextStatus });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update table status.');
    }
  };

  const handleServeOrder = async (orderId) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: 'served' });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update order status.');
    }
  };

  if (loading) return <p style={{ padding: '1rem' }}>Loading waiter dashboard...</p>;

  return (
    <section aria-labelledby="waiter-heading" style={{ padding: '1rem', maxWidth: '1100px', margin: '0 auto' }}>
      <h1 id="waiter-heading">Waiter Dashboard</h1>
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}

      <h2>Floor Tables</h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        {tables.map((t) => (
          <TableTile key={t.id} table={t} onToggleStatus={handleToggleTable} />
        ))}
      </div>

      <h2>Active Orders</h2>
      {orders.length === 0 ? (
        <p>No active orders right now.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1rem',
          }}
        >
          {orders.map((order) => (
            <article
              key={order.id}
              style={{
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                backgroundColor: '#ffffff',
              }}
            >
              <strong>Order #{order.id} {order.table_id ? `(Table #${order.table_id})` : ''}</strong>
              <span>Status: {order.status}</span>
              {order.status === 'ready' && (
                <button
                  type="button"
                  onClick={() => handleServeOrder(order.id)}
                  style={{ padding: '0.5rem', cursor: 'pointer' }}
                >
                  Mark Served
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}