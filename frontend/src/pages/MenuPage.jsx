import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function MenuItemCard({ item, cartEntry, onAdd, onRemove, onNoteChange }) {
  const quantity = cartEntry?.quantity || 0;

  return (
    <article style={styles.card}>
      <div>
        <div style={styles.cardTop}>
          <h2 style={styles.itemTitle}>{item.name}</h2>
          <span style={styles.price}>Rs. {Number(item.price).toFixed(2)}</span>
        </div>
        <p style={styles.desc}>{item.description || 'Freshly prepared to order.'}</p>
      </div>

      <div style={styles.cardBottom}>
        <div style={styles.cardFooter}>
          <span style={styles.categoryTag}>{item.category_name}</span>
          {quantity > 0 ? (
            <div style={styles.qtyControls}>
              <button type="button" onClick={() => onRemove(item.id)} style={styles.qtyBtn}>
                -
              </button>
              <span style={{ fontWeight: 600 }}>{quantity}</span>
              <button type="button" onClick={() => onAdd(item)} style={styles.qtyBtn}>
                +
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => onAdd(item)} style={styles.addBtn}>
              + Add
            </button>
          )}
        </div>

        {quantity > 0 && (
          <input
            type="text"
            placeholder="Item note (e.g. extra spicy, no ice)..."
            value={cartEntry.item_note || ''}
            onChange={(e) => onNoteChange(item.id, e.target.value)}
            style={styles.noteInput}
          />
        )}
      </div>
    </article>
  );
}

export default function MenuPage() {
  const navigate = useNavigate();

  // Menu & filters state
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Cart & checkout state: { [itemId]: { item, quantity, item_note } }
  const [cart, setCart] = useState({});
  const [orderType, setOrderType] = useState('dine_in');
  const [tableId, setTableId] = useState('1');
  const [pickupTime, setPickupTime] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');

  // Fetch categories & menu items from backend
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError('');
        const [catRes, menuRes] = await Promise.all([
          api.get('/menu/categories'),
          api.get('/menu'),
        ]);
        setCategories(catRes.data || []);
        setItems(menuRes.data || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load menu items.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Filtered menu items
  const visibleItems = items.filter((item) => {
    const matchesCategory =
      selectedCategory === 'All' || item.category_name === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Cart handlers
  const handleAdd = (item) => {
    setCart((prev) => {
      const existing = prev[item.id];
      return {
        ...prev,
        [item.id]: {
          item,
          quantity: (existing?.quantity || 0) + 1,
          item_note: existing?.item_note || '',
        },
      };
    });
  };

  const handleRemove = (id) => {
    setCart((prev) => {
      const existing = prev[id];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const { [id]: _, ...rest } = prev;
        return rest;
      }
      return {
        ...prev,
        [id]: { ...existing, quantity: existing.quantity - 1 },
      };
    });
  };

  const handleNoteChange = (id, note) => {
    setCart((prev) => ({
      ...prev,
      [id]: { ...prev[id], item_note: note },
    }));
  };

  const cartList = Object.values(cart);
  const totalItems = cartList.reduce((sum, entry) => sum + entry.quantity, 0);
  const totalPrice = cartList.reduce(
    (sum, entry) => sum + Number(entry.item.price) * entry.quantity,
    0
  );

  // Place Order API Call
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cartList.length === 0) return;

    setOrderError('');
    setSubmitting(true);

    try {
      const payload = {
        order_type: orderType,
        table_id: orderType === 'dine_in' ? Number(tableId) : null,
        pickup_time: orderType === 'takeaway' && pickupTime ? pickupTime : null,
        notes: orderNotes.trim() || null,
        items: cartList.map((entry) => ({
          menu_item_id: entry.item.id,
          quantity: entry.quantity,
          item_note: entry.item_note.trim() || null,
        })),
      };

      await api.post('/orders', payload);
      setCart({});
      setOrderNotes('');
      navigate('/orders');
    } catch (err) {
      setOrderError(err.response?.data?.error || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={styles.pageGrid}>
      {/* LEFT SIDE: MENU BROWSER */}
      <section aria-labelledby="menu-heading">
        <div style={styles.topBar}>
          <h1 id="menu-heading" style={styles.heading}>
            Our Menu
          </h1>
          <input
            type="search"
            placeholder="Search dishes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchInput}
          />
        </div>

        {/* Category Filter Pills */}
        <div style={styles.filterRow} role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            style={{
              ...styles.filterBtn,
              ...(selectedCategory === 'All' ? styles.filterBtnActive : {}),
            }}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              style={{
                ...styles.filterBtn,
                ...(selectedCategory === cat.name ? styles.filterBtnActive : {}),
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {error && <p role="alert" style={styles.errorText}>{error}</p>}

        {loading ? (
          <p>Loading menu...</p>
        ) : visibleItems.length === 0 ? (
          <p style={{ color: '#64748b' }}>No dishes match your filter.</p>
        ) : (
          <div style={styles.grid}>
            {visibleItems.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                cartEntry={cart[item.id]}
                onAdd={handleAdd}
                onRemove={handleRemove}
                onNoteChange={handleNoteChange}
              />
            ))}
          </div>
        )}
      </section>

      {/* RIGHT SIDE: CART & ORDER CHECKOUT */}
      <aside style={styles.cartBox} aria-label="Your Order Cart">
        <h2 style={styles.cartHeading}>Your Cart ({totalItems})</h2>

        {cartList.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: '0.92rem' }}>
            Your cart is empty. Add items from the menu to place an order.
          </p>
        ) : (
          <form onSubmit={handlePlaceOrder} style={styles.cartForm}>
            <ul style={styles.cartList}>
              {cartList.map(({ item, quantity, item_note }) => (
                <li key={item.id} style={styles.cartItem}>
                  <div style={styles.cartItemTop}>
                    <span>
                      <strong>{item.name}</strong> × {quantity}
                    </span>
                    <span>Rs. {(Number(item.price) * quantity).toFixed(2)}</span>
                  </div>
                  {item_note && (
                    <small style={{ color: '#64748b' }}>Note: {item_note}</small>
                  )}
                </li>
              ))}
            </ul>

            <div style={styles.totalRow}>
              <span>Total</span>
              <span>Rs. {totalPrice.toFixed(2)}</span>
            </div>

            {/* Order Type Selection */}
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Order Type</label>
              <div style={styles.radioRow}>
                <label style={styles.radioLabel}>
                  <input
                    type="radio"
                    name="orderType"
                    value="dine_in"
                    checked={orderType === 'dine_in'}
                    onChange={(e) => setOrderType(e.target.value)}
                  />
                  Dine-In
                </label>
                <label style={styles.radioLabel}>
                  <input
                    type="radio"
                    name="orderType"
                    value="takeaway"
                    checked={orderType === 'takeaway'}
                    onChange={(e) => setOrderType(e.target.value)}
                  />
                  Takeaway
                </label>
              </div>
            </div>

            {orderType === 'dine_in' ? (
              <div style={styles.fieldGroup}>
                <label htmlFor="tableId" style={styles.label}>
                  Table Number / ID
                </label>
                <input
                  id="tableId"
                  type="number"
                  min="1"
                  required
                  value={tableId}
                  onChange={(e) => setTableId(e.target.value)}
                  style={styles.input}
                />
              </div>
            ) : (
              <div style={styles.fieldGroup}>
                <label htmlFor="pickupTime" style={styles.label}>
                  Pickup Time (optional)
                </label>
                <input
                  id="pickupTime"
                  type="datetime-local"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  style={styles.input}
                />
              </div>
            )}

            <div style={styles.fieldGroup}>
              <label htmlFor="orderNotes" style={styles.label}>
                Kitchen Notes (optional)
              </label>
              <textarea
                id="orderNotes"
                rows="2"
                placeholder="Any special instructions for the kitchen..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                style={styles.input}
              />
            </div>

            {orderError && <p role="alert" style={styles.errorText}>{orderError}</p>}

            <button type="submit" disabled={submitting} style={styles.checkoutBtn}>
              {submitting ? 'Placing Order...' : `Place Order (Rs. ${totalPrice.toFixed(2)})`}
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}

const styles = {
  pageGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '1.5rem',
    alignItems: 'start',
  },
  topBar: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1rem',
  },
  heading: {
    margin: 0,
    fontSize: '1.6rem',
  },
  searchInput: {
    padding: '0.5rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    minWidth: '220px',
    fontSize: '0.95rem',
  },
  filterRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginBottom: '1.25rem',
  },
  filterBtn: {
    padding: '0.45rem 0.85rem',
    borderRadius: '999px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    cursor: 'pointer',
    fontSize: '0.9rem',
  },
  filterBtnActive: {
    backgroundColor: '#0f172a',
    color: '#ffffff',
    borderColor: '#0f172a',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1rem',
  },
  card: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: '0.75rem',
  },
  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '0.5rem',
    marginBottom: '0.4rem',
  },
  itemTitle: {
    margin: 0,
    fontSize: '1.05rem',
  },
  price: {
    fontWeight: 700,
    color: '#0284c7',
    whiteSpace: 'nowrap',
  },
  desc: {
    margin: 0,
    color: '#475569',
    fontSize: '0.9rem',
  },
  cardBottom: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
  },
  categoryTag: {
    fontSize: '0.78rem',
    backgroundColor: '#f1f5f9',
    color: '#334155',
    padding: '0.25rem 0.55rem',
    borderRadius: '6px',
  },
  addBtn: {
    padding: '0.4rem 0.85rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontWeight: 600,
    cursor: 'pointer',
  },
  qtyControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  qtyBtn: {
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    cursor: 'pointer',
    fontWeight: 700,
  },
  noteInput: {
    padding: '0.35rem 0.6rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.82rem',
  },
  cartBox: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '1.15rem',
    position: 'sticky',
    top: '1rem',
  },
  cartHeading: {
    margin: '0 0 0.75rem 0',
    fontSize: '1.2rem',
    borderBottom: '1px solid #e2e8f0',
    paddingBottom: '0.5rem',
  },
  cartForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
  },
  cartList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  cartItem: {
    borderBottom: '1px dashed #e2e8f0',
    paddingBottom: '0.4rem',
    fontSize: '0.92rem',
  },
  cartItemTop: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '0.5rem',
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontWeight: 700,
    fontSize: '1.05rem',
    paddingTop: '0.25rem',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#334155',
  },
  radioRow: {
    display: 'flex',
    gap: '1rem',
  },
  radioLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.92rem',
    cursor: 'pointer',
  },
  input: {
    padding: '0.45rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '0.92rem',
    fontFamily: 'inherit',
  },
  checkoutBtn: {
    padding: '0.65rem 1rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.98rem',
    cursor: 'pointer',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: '0.88rem',
    margin: 0,
  },
};