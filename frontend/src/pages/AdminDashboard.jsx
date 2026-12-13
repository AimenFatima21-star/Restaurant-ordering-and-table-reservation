import { useEffect, useState } from 'react';
import api from '../services/api';

const emptyCategory = { name: '', description: '' };
const emptyMenuItem = {
  category_id: '',
  name: '',
  description: '',
  price: '',
  image_url: '',
  is_available: true,
};
const emptyTable = {
  table_number: '',
  capacity: '',
  status: 'available',
};

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('categories');

  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [tables, setTables] = useState([]);

  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  const [menuForm, setMenuForm] = useState(emptyMenuItem);
  const [editingMenuId, setEditingMenuId] = useState(null);

  const [tableForm, setTableForm] = useState(emptyTable);
  const [editingTableId, setEditingTableId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const clearAlerts = () => {
    setMessage('');
    setError('');
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [catRes, menuRes, tableRes] = await Promise.all([
        api.get('/categories'),
        api.get('/menu'),
        api.get('/tables'),
      ]);
      const catList = Array.isArray(catRes.data) ? catRes.data : [];
      setCategories(catList);
      setMenuItems(Array.isArray(menuRes.data) ? menuRes.data : []);
      setTables(Array.isArray(tableRes.data) ? tableRes.data : []);

      if (catList.length > 0) {
        setMenuForm((prev) => ({
          ...prev,
          category_id: prev.category_id || String(catList[0].id),
        }));
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // ---------------- CATEGORIES CRUD ----------------
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    try {
      if (editingCategoryId) {
        await api.put(`/categories/${editingCategoryId}`, categoryForm);
        setMessage('Category updated successfully');
      } else {
        await api.post('/categories', categoryForm);
        setMessage('Category created successfully');
      }
      setCategoryForm(emptyCategory);
      setEditingCategoryId(null);
      await fetchAllData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error saving category');
    }
  };

  const handleEditCategory = (cat) => {
    clearAlerts();
    setEditingCategoryId(cat.id);
    setCategoryForm({
      name: cat.name || '',
      description: cat.description || '',
    });
  };

  const handleDeleteCategory = async (id) => {
    clearAlerts();
    try {
      await api.delete(`/categories/${id}`);
      setMessage('Category deleted');
      if (editingCategoryId === id) {
        setEditingCategoryId(null);
        setCategoryForm(emptyCategory);
      }
      await fetchAllData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error deleting category');
    }
  };

  // ---------------- MENU ITEMS CRUD ----------------
  const handleMenuSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    try {
      const payload = {
        category_id: Number(menuForm.category_id),
        name: menuForm.name.trim(),
        description: menuForm.description.trim() || null,
        price: Number(menuForm.price),
        image_url: menuForm.image_url.trim() || null,
        is_available: Boolean(menuForm.is_available),
      };

      if (editingMenuId) {
        await api.put(`/menu/${editingMenuId}`, payload);
        setMessage('Menu item updated successfully');
      } else {
        await api.post('/menu', payload);
        setMessage('Menu item created successfully');
      }

      setMenuForm({
        ...emptyMenuItem,
        category_id: categories[0] ? String(categories[0].id) : '',
      });
      setEditingMenuId(null);
      await fetchAllData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error saving menu item');
    }
  };

  const handleEditMenu = (item) => {
    clearAlerts();
    setEditingMenuId(item.id);
    setMenuForm({
      category_id: String(item.category_id || ''),
      name: item.name || '',
      description: item.description || '',
      price: item.price !== undefined ? String(item.price) : '',
      image_url: item.image_url || '',
      is_available: Boolean(item.is_available),
    });
  };

  const handleDeleteMenu = async (id) => {
    clearAlerts();
    try {
      await api.delete(`/menu/${id}`);
      setMessage('Menu item deleted');
      if (editingMenuId === id) {
        setEditingMenuId(null);
      }
      await fetchAllData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error deleting menu item');
    }
  };

  // ---------------- TABLES + QR URL CRUD ----------------
  const handleTableSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    try {
      const payload = {
        table_number: Number(tableForm.table_number),
        capacity: Number(tableForm.capacity),
        status: tableForm.status,
      };

      if (editingTableId) {
        await api.put(`/tables/${editingTableId}`, payload);
        setMessage('Table & QR URL updated successfully');
      } else {
        await api.post('/tables', payload);
        setMessage('Table & QR URL created successfully');
      }

      setTableForm(emptyTable);
      setEditingTableId(null);
      await fetchAllData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error saving table');
    }
  };

  const handleEditTable = (tbl) => {
    clearAlerts();
    setEditingTableId(tbl.id);
    setTableForm({
      table_number: String(tbl.table_number || ''),
      capacity: String(tbl.capacity || ''),
      status: tbl.status || 'available',
    });
  };

  const handleDeleteTable = async (id) => {
    clearAlerts();
    try {
      await api.delete(`/tables/${id}`);
      setMessage('Table deleted');
      if (editingTableId === id) {
        setEditingTableId(null);
        setTableForm(emptyTable);
      }
      await fetchAllData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error deleting table');
    }
  };

  const copyQrUrl = async (url) => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setMessage(`Copied QR URL: ${url}`);
    } catch {
      setError('Could not copy QR URL automatically');
    }
  };

  return (
    <div style={{ maxWidth: '1050px', margin: '24px auto', padding: '0 16px' }}>
      <h2>Admin Dashboard — Menu, Categories & Tables</h2>

      {message && (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: '12px',
            background: '#e6f4ea',
            color: '#137333',
            borderRadius: '6px',
          }}
        >
          {message}
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: '12px',
            background: '#fce8e6',
            color: '#c5221f',
            borderRadius: '6px',
          }}
        >
          {error}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button
          type="button"
          onClick={() => {
            clearAlerts();
            setActiveTab('categories');
          }}
          style={{
            padding: '8px 16px',
            fontWeight: activeTab === 'categories' ? 'bold' : 'normal',
          }}
        >
          Categories ({categories.length})
        </button>
        <button
          type="button"
          onClick={() => {
            clearAlerts();
            setActiveTab('menu');
          }}
          style={{
            padding: '8px 16px',
            fontWeight: activeTab === 'menu' ? 'bold' : 'normal',
          }}
        >
          Menu Items ({menuItems.length})
        </button>
        <button
          type="button"
          onClick={() => {
            clearAlerts();
            setActiveTab('tables');
          }}
          style={{
            padding: '8px 16px',
            fontWeight: activeTab === 'tables' ? 'bold' : 'normal',
          }}
        >
          Tables & QR URLs ({tables.length})
        </button>
      </div>

      {loading && <p>Loading...</p>}

      {/* ================= CATEGORIES TAB ================= */}
      {activeTab === 'categories' && (
        <div>
          <form
            onSubmit={handleCategorySubmit}
            style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}
          >
            <input
              type="text"
              placeholder="Category Name (e.g. Fast Food)"
              value={categoryForm.name}
              onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Description"
              value={categoryForm.description}
              onChange={(e) =>
                setCategoryForm({ ...categoryForm, description: e.target.value })
              }
            />
            <button type="submit">
              {editingCategoryId ? 'Update Category' : 'Add Category'}
            </button>
            {editingCategoryId && (
              <button
                type="button"
                onClick={() => {
                  setEditingCategoryId(null);
                  setCategoryForm(emptyCategory);
                }}
              >
                Cancel
              </button>
            )}
          </form>

          <table border="1" cellPadding="8" cellSpacing="0" width="100%">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Description</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr>
                  <td colSpan="4">No categories found</td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id}>
                    <td>{cat.id}</td>
                    <td>{cat.name}</td>
                    <td>{cat.description || '-'}</td>
                    <td>
                      <button type="button" onClick={() => handleEditCategory(cat)}>
                        Edit
                      </button>{' '}
                      <button type="button" onClick={() => handleDeleteCategory(cat.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ================= MENU ITEMS TAB ================= */}
      {activeTab === 'menu' && (
        <div>
          <form
            onSubmit={handleMenuSubmit}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
              marginBottom: '20px',
            }}
          >
            <select
              value={menuForm.category_id}
              onChange={(e) => setMenuForm({ ...menuForm, category_id: e.target.value })}
              required
            >
              <option value="">Select Category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Item Name (e.g. Zinger Burger)"
              value={menuForm.name}
              onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
              required
            />

            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Price"
              value={menuForm.price}
              onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
              required
            />

            <input
              type="text"
              placeholder="Description"
              value={menuForm.description}
              onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
            />

            <input
              type="text"
              placeholder="Image URL (optional)"
              value={menuForm.image_url}
              onChange={(e) => setMenuForm({ ...menuForm, image_url: e.target.value })}
            />

            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input
                type="checkbox"
                checked={menuForm.is_available}
                onChange={(e) =>
                  setMenuForm({ ...menuForm, is_available: e.target.checked })
                }
              />
              Available
            </label>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit">
                {editingMenuId ? 'Update Item' : 'Add Item'}
              </button>
              {editingMenuId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingMenuId(null);
                    setMenuForm({
                      ...emptyMenuItem,
                      category_id: categories[0] ? String(categories[0].id) : '',
                    });
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <table border="1" cellPadding="8" cellSpacing="0" width="100%">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Available</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {menuItems.length === 0 ? (
                <tr>
                  <td colSpan="6">No menu items found</td>
                </tr>
              ) : (
                menuItems.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>
                      <strong>{item.name}</strong>
                      {item.description ? <div><small>{item.description}</small></div> : null}
                    </td>
                    <td>{item.category_name || item.category_id}</td>
                    <td>{item.price}</td>
                    <td>{item.is_available ? 'Yes' : 'No'}</td>
                    <td>
                      <button type="button" onClick={() => handleEditMenu(item)}>
                        Edit
                      </button>{' '}
                      <button type="button" onClick={() => handleDeleteMenu(item.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ================= TABLES & QR URLS TAB ================= */}
      {activeTab === 'tables' && (
        <div>
          <form
            onSubmit={handleTableSubmit}
            style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}
          >
            <input
              type="number"
              min="1"
              placeholder="Table Number (e.g. 2)"
              value={tableForm.table_number}
              onChange={(e) =>
                setTableForm({ ...tableForm, table_number: e.target.value })
              }
              required
            />
            <input
              type="number"
              min="1"
              placeholder="Capacity (e.g. 4)"
              value={tableForm.capacity}
              onChange={(e) => setTableForm({ ...tableForm, capacity: e.target.value })}
              required
            />
            <select
              value={tableForm.status}
              onChange={(e) => setTableForm({ ...tableForm, status: e.target.value })}
            >
              <option value="available">available</option>
              <option value="occupied">occupied</option>
              <option value="reserved">reserved</option>
            </select>
            <button type="submit">
              {editingTableId ? 'Update Table' : 'Add Table'}
            </button>
            {editingTableId && (
              <button
                type="button"
                onClick={() => {
                  setEditingTableId(null);
                  setTableForm(emptyTable);
                }}
              >
                Cancel
              </button>
            )}
          </form>

          <table border="1" cellPadding="8" cellSpacing="0" width="100%">
            <thead>
              <tr>
                <th>ID</th>
                <th>Table #</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>QR Code URL</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tables.length === 0 ? (
                <tr>
                  <td colSpan="6">No tables found</td>
                </tr>
              ) : (
                tables.map((tbl) => (
                  <tr key={tbl.id}>
                    <td>{tbl.id}</td>
                    <td>{tbl.table_number}</td>
                    <td>{tbl.capacity}</td>
                    <td>{tbl.status}</td>
                    <td>
                      <span style={{ wordBreak: 'break-all' }}>{tbl.qr_code_url}</span>
                      {tbl.qr_code_url && (
                        <>
                          {' '}
                          <button
                            type="button"
                            onClick={() => copyQrUrl(tbl.qr_code_url)}
                          >
                            Copy
                          </button>
                        </>
                      )}
                    </td>
                    <td>
                      <button type="button" onClick={() => handleEditTable(tbl)}>
                        Edit
                      </button>{' '}
                      <button type="button" onClick={() => handleDeleteTable(tbl.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}