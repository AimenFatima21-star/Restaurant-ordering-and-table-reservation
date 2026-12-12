import { useState } from 'react';

function MenuItemCard({ item, quantity, onAdd, onRemove }) {
  return (
    <article style={gridStyles.card}>
      <div style={gridStyles.cardTop}>
        <h2 style={gridStyles.itemTitle}>{item.name}</h2>
        <span style={gridStyles.price}>${item.price.toFixed(2)}</span>
      </div>
      <p style={gridStyles.desc}>{item.description}</p>
      <div style={gridStyles.cardFooter}>
        <span style={gridStyles.categoryTag}>{item.category}</span>
        {quantity > 0 ? (
          <div style={gridStyles.qtyControls}>
            <button type="button" onClick={() => onRemove(item.id)} style={gridStyles.qtyBtn}>
              -
            </button>
            <span>{quantity}</span>
            <button type="button" onClick={() => onAdd(item.id)} style={gridStyles.qtyBtn}>
              +
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => onAdd(item.id)} style={gridStyles.addBtn}>
            Add
          </button>
        )}
      </div>
    </article>
  );
}

const SAMPLE_ITEMS = [
  { id: 1, name: 'Margherita Flatbread', category: 'Mains', price: 12.5, description: 'San Marzano tomato, fresh mozzarella, basil.' },
  { id: 2, name: 'Crispy Calamari', category: 'Starters', price: 10.0, description: 'Served with lemon herb aioli.' },
  { id: 3, name: 'Grilled Salmon Bowl', category: 'Mains', price: 18.0, description: 'Herb rice, roasted greens, citrus glaze.' },
  { id: 4, name: 'Tiramisu Cup', category: 'Desserts', price: 7.5, description: 'Espresso-soaked ladyfingers and mascarpone.' },
];

export default function MenuPage({ items = SAMPLE_ITEMS }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState({});

  const categories = ['All', ...new Set(items.map((item) => item.category))];
  const visibleItems =
    selectedCategory === 'All'
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const handleAdd = (id) => {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const handleRemove = (id) => {
    setCart((prev) => {
      const nextCount = (prev[id] || 0) - 1;
      if (nextCount <= 0) {
        const { [id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [id]: nextCount };
    });
  };

  const totalItems = Object.values(cart).reduce((sum, count) => sum + count, 0);

  return (
    <section aria-labelledby="menu-heading">
      <div style={gridStyles.topBar}>
        <h1 id="menu-heading" style={gridStyles.heading}>
          Menu
        </h1>
        <p style={gridStyles.summary}>Selected items: {totalItems}</p>
      </div>

      <div style={gridStyles.filterRow} role="group" aria-label="Filter by category">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            style={{
              ...gridStyles.filterBtn,
              ...(selectedCategory === cat ? gridStyles.filterBtnActive : {}),
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      <div style={gridStyles.grid}>
        {visibleItems.map((item) => (
          <MenuItemCard
            key={item.id}
            item={item}
            quantity={cart[item.id] || 0}
            onAdd={handleAdd}
            onRemove={handleRemove}
          />
        ))}
      </div>
    </section>
  );
}

const gridStyles = {
  topBar: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: '0.5rem',
    marginBottom: '1rem',
  },
  heading: {
    margin: 0,
    fontSize: '1.6rem',
  },
  summary: {
    margin: 0,
    fontWeight: 600,
    color: '#334155',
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
  },
  itemTitle: {
    margin: 0,
    fontSize: '1.05rem',
  },
  price: {
    fontWeight: 700,
    whiteSpace: 'nowrap',
  },
  desc: {
    margin: 0,
    color: '#475569',
    fontSize: '0.92rem',
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
  },
  categoryTag: {
    fontSize: '0.8rem',
    backgroundColor: '#f1f5f9',
    padding: '0.25rem 0.55rem',
    borderRadius: '6px',
  },
  addBtn: {
    padding: '0.4rem 0.8rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#0284c7',
    color: '#ffffff',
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
  },
};