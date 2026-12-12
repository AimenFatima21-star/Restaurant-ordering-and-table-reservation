import { useState, useEffect } from 'react';
import api from '../services/api';

export default function AdminDashboard() {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const loadMenu = async () => {
    try {
      setError('');
      const res = await api.get('/menu');
      setMenuItems(Array.isArray(res.data) ? res.data : res.data.items || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load menu items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const validate = (values) => {
    const next = {};
    if (!values.name.trim()) next.name = 'Dish name is required.';
    if (!values.category.trim()) next.category = 'Category is required.';

    const priceNum = Number(values.price);
    if (!values.price || Number.isNaN(priceNum) || priceNum <= 0) {
      next.price = 'Price must be greater than 0.';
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

  const handleCreate = async (e) => {
    e.preventDefault();
    const validationErrors = validate(formData);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await api.post('/menu', {
        name: formData.name.trim(),
        category: formData.category.trim(),
        price: Number(formData.price),
        description: formData.description.trim(),
      });
      setFormData({ name: '', category: '', price: '', description: '' });
      await loadMenu();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not add menu item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/menu/${id}`);
      await loadMenu();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete menu item.');
    }
  };

  return (
    <section aria-labelledby="admin-heading" style={{ padding: '1rem', maxWidth: '1100px', margin: '0 auto' }}>
      <h1 id="admin-heading">Admin Dashboard — Menu Management</h1>
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}

      <form
        onSubmit={handleCreate}
        noValidate
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem',
          padding: '1.25rem',
          border: '1px solid #d1d5db',
          borderRadius: '8px',
          marginBottom: '2rem',
          backgroundColor: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label htmlFor="dish-name">Dish Name</label>
          <input
            id="dish-name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            placeholder="Chicken Karahi"
            aria-invalid={Boolean(errors.name)}
            style={{ padding: '0.5rem' }}
          />
          {errors.name && <span style={{ color: '#b91c1c', fontSize: '0.85rem' }}>{errors.name}</span>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label htmlFor="dish-category">Category</label>
          <input
            id="dish-category"
            name="category"
            type="text"
            value={formData.category}
            onChange={handleChange}
            placeholder="Mains, Starters, Drinks..."
            aria-invalid={Boolean(errors.category)}
            style={{ padding: '0.5rem' }}
          />
          {errors.category && <span style={{ color: '#b91c1c', fontSize: '0.85rem' }}>{errors.category}</span>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label htmlFor="dish-price">Price (Rs.)</label>
          <input
            id="dish-price"
            name="price"
            type="number"
            step="0.01"
            value={formData.price}
            onChange={handleChange}
            placeholder="1200"
            aria-invalid={Boolean(errors.price)}
            style={{ padding: '0.5rem' }}
          />
          {errors.price && <span style={{ color: '#b91c1c', fontSize: '0.85rem' }}>{errors.price}</span>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label htmlFor="dish-description">Description</label>
          <input
            id="dish-description"
            name="description"
            type="text"
            value={formData.description}
            onChange={handleChange}
            placeholder="Short description..."
            style={{ padding: '0.5rem' }}
          />
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <button type="submit" disabled={submitting} style={{ padding: '0.6rem 1.2rem', cursor: 'pointer' }}>
            {submitting ? 'Saving...' : 'Add Menu Item'}
          </button>
        </div>
      </form>

      <h2>Current Menu Items</h2>
      {loading ? (
        <p>Loading menu...</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1rem',
          }}
        >
          {menuItems.map((item) => (
            <article
              key={item.id}
              style={{
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
                backgroundColor: '#ffffff',
              }}
            >
              <strong>{item.name}</strong>
              <span style={{ fontSize: '0.85rem', color: '#4b5563' }}>{item.category}</span>
              <span>Rs. {Number(item.price).toFixed(2)}</span>
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                style={{ marginTop: '0.5rem', padding: '0.4rem', cursor: 'pointer' }}
              >
                Delete
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}