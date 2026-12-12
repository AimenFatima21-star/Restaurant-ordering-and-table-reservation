
import { useState, useEffect } from 'react';
import api from '../services/api';

function ReservationCard({ reservation, onCancel }) {
  const canCancel = reservation.status === 'pending' || reservation.status === 'confirmed';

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
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>Reservation #{reservation.id}</strong>
        <span style={{ fontSize: '0.85rem', textTransform: 'capitalize' }}>
          {reservation.status}
        </span>
      </header>
      <p style={{ margin: 0 }}>
        <strong>Date &amp; Time:</strong> {reservation.reservation_date} at {reservation.reservation_time}
      </p>
      <p style={{ margin: 0 }}>
        <strong>Party Size:</strong> {reservation.party_size} guests
      </p>
      {reservation.table_number && (
        <p style={{ margin: 0 }}>
          <strong>Table:</strong> #{reservation.table_number}
        </p>
      )}
      {canCancel && (
        <button
          type="button"
          onClick={() => onCancel(reservation.id)}
          style={{ marginTop: '0.5rem', padding: '0.45rem 0.75rem', cursor: 'pointer' }}
        >
          Cancel Reservation
        </button>
      )}
    </article>
  );
}

export default function Reservations() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [formData, setFormData] = useState({
    reservation_date: '',
    reservation_time: '',
    party_size: '2',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReservations = async () => {
    try {
      setFetchError('');
      const res = await api.get('/reservations/my');
      setReservations(Array.isArray(res.data) ? res.data : res.data.reservations || []);
    } catch (err) {
      setFetchError(err.response?.data?.error || 'Could not load reservations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, []);

  const validate = (values) => {
    const next = {};
    const today = new Date().toISOString().split('T')[0];

    if (!values.reservation_date) {
      next.reservation_date = 'Please select a reservation date.';
    } else if (values.reservation_date < today) {
      next.reservation_date = 'Date cannot be in the past.';
    }

    if (!values.reservation_time) {
      next.reservation_time = 'Please select a time slot.';
    }

    const size = Number(values.party_size);
    if (!values.party_size || Number.isNaN(size) || size < 1 || size > 20) {
      next.party_size = 'Party size must be between 1 and 20 guests.';
    }

    return next;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...formData, [name]: value };
    setFormData(updated);
    if (errors[name]) {
      const fieldErrors = validate(updated);
      setErrors((prev) => ({ ...prev, [name]: fieldErrors[name] || '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const validationErrors = validate(formData);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await api.post('/reservations', {
        reservation_date: formData.reservation_date,
        reservation_time: formData.reservation_time,
        party_size: Number(formData.party_size),
        notes: formData.notes.trim(),
      });
      setFormData({ reservation_date: '', reservation_time: '', party_size: '2', notes: '' });
      await loadReservations();
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Failed to create reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.patch(`/reservations/${id}/cancel`);
      await loadReservations();
    } catch (err) {
      setFetchError(err.response?.data?.error || 'Could not cancel reservation.');
    }
  };

  return (
    <section aria-labelledby="reservations-heading" style={{ padding: '1rem', maxWidth: '1000px', margin: '0 auto' }}>
      <h1 id="reservations-heading">Table Reservations</h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          padding: '1.25rem',
          border: '1px solid #d1d5db',
          borderRadius: '8px',
          marginBottom: '2rem',
          backgroundColor: '#ffffff',
        }}
      >
        {submitError && (
          <p role="alert" style={{ gridColumn: '1 / -1', color: '#b91c1c', margin: 0 }}>
            {submitError}
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label htmlFor="reservation_date">Date</label>
          <input
            id="reservation_date"
            name="reservation_date"
            type="date"
            value={formData.reservation_date}
            onChange={handleChange}
            aria-invalid={Boolean(errors.reservation_date)}
            style={{ padding: '0.5rem' }}
          />
          {errors.reservation_date && (
            <span style={{ color: '#b91c1c', fontSize: '0.85rem' }}>{errors.reservation_date}</span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label htmlFor="reservation_time">Time</label>
          <input
            id="reservation_time"
            name="reservation_time"
            type="time"
            value={formData.reservation_time}
            onChange={handleChange}
            aria-invalid={Boolean(errors.reservation_time)}
            style={{ padding: '0.5rem' }}
          />
          {errors.reservation_time && (
            <span style={{ color: '#b91c1c', fontSize: '0.85rem' }}>{errors.reservation_time}</span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label htmlFor="party_size">Guests</label>
          <input
            id="party_size"
            name="party_size"
            type="number"
            min="1"
            max="20"
            value={formData.party_size}
            onChange={handleChange}
            aria-invalid={Boolean(errors.party_size)}
            style={{ padding: '0.5rem' }}
          />
          {errors.party_size && (
            <span style={{ color: '#b91c1c', fontSize: '0.85rem' }}>{errors.party_size}</span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label htmlFor="notes">Special Requests (Optional)</label>
          <input
            id="notes"
            name="notes"
            type="text"
            value={formData.notes}
            onChange={handleChange}
            placeholder="Window seat, allergies..."
            style={{ padding: '0.5rem' }}
          />
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <button type="submit" disabled={submitting} style={{ padding: '0.6rem 1.2rem', cursor: 'pointer' }}>
            {submitting ? 'Booking...' : 'Book Table'}
          </button>
        </div>
      </form>

      <h2>My Reservations</h2>
      {fetchError && <p role="alert" style={{ color: '#b91c1c' }}>{fetchError}</p>}
      {loading ? (
        <p>Loading reservations...</p>
      ) : reservations.length === 0 ? (
        <p>You have no reservations yet.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1rem',
          }}
        >
          {reservations.map((res) => (
            <ReservationCard key={res.id} reservation={res} onCancel={handleCancel} />
          ))}
        </div>
      )}
    </section>
  );
}