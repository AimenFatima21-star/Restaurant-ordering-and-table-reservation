import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext'; // <--- IMPORT THE HOOK

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  
  // GET USER AND LOGOUT DIRECTLY FROM CONTEXT
  const { user, logout } = useAuth(); 
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header style={styles.header}>
      <div style={styles.headerInner}>
        <Link to="/" style={styles.brand}>
          BistroDesk
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          style={styles.menuToggle}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav
          aria-label="Primary Navigation"
          style={{
            ...styles.nav,
            ...(menuOpen ? styles.navOpen : {}),
          }}
        >
          <Link to="/" style={styles.navLink} onClick={() => setMenuOpen(false)}>
            Menu
          </Link>
          
          {/* Only show these if the user is logged in */}
          {user && (
            <>
              <Link to="/reservations" style={styles.navLink} onClick={() => setMenuOpen(false)}>
                Reservations
              </Link>
              <Link to="/orders" style={styles.navLink} onClick={() => setMenuOpen(false)}>
                Orders
              </Link>
              {/* Only show Admin Menu if the user is an admin */}
              {user.role === 'admin' && (
                <Link to="/admin/menu" style={styles.navLink} onClick={() => setMenuOpen(false)}>
                  Admin Menu
                </Link>
              )}
            </>
          )}

          {/* Toggle Login/Logout Button */}
          {user ? (
            <button type="button" onClick={handleLogout} style={styles.actionBtn}>
              Logout ({user.role})
            </button>
          ) : (
            <Link to="/login" style={styles.actionBtn} onClick={() => setMenuOpen(false)}>
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ restaurantName = 'BistroDesk' }) {
  return (
    <footer style={styles.footer}>
      <div style={styles.footerInner}>
        <p style={styles.footerText}>{restaurantName} — Table Reservation & Ordering</p>
        <p style={styles.footerSub}>Open Daily 11:00 AM – 11:00 PM</p>
      </div>
    </footer>
  );
}

// Notice how Layout no longer needs user or onLogout props!
export default function Layout({ children }) {
  return (
    <div style={styles.pageShell}>
      <SiteHeader />
      <main style={styles.main}>{children}</main>
      <SiteFooter />
    </div>
  );
}

const styles = {
  // ... KEEP ALL YOUR EXACT STYLES HERE (I didn't change them) ...
  pageShell: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
  },
  header: {
    backgroundColor: '#1e293b',
    color: '#ffffff',
    padding: '0.75rem 1rem',
  },
  headerInner: {
    maxWidth: '1120px',
    margin: '0 auto',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
  },
  brand: {
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '1.15rem',
    textDecoration: 'none',
  },
  menuToggle: {
    padding: '0.4rem 0.75rem',
    borderRadius: '6px',
    border: '1px solid #475569',
    backgroundColor: '#334155',
    color: '#ffffff',
    cursor: 'pointer',
  },
  nav: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '0.75rem',
    width: '100%',
  },
  navOpen: {
    display: 'flex',
  },
  navLink: {
    color: '#e2e8f0',
    textDecoration: 'none',
    fontSize: '0.95rem',
    padding: '0.25rem 0.4rem',
  },
  actionBtn: {
    marginLeft: 'auto',
    padding: '0.4rem 0.8rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#0ea5e9',
    color: '#ffffff',
    textDecoration: 'none',
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  main: {
    flex: 1,
    width: '100%',
    maxWidth: '1120px',
    margin: '0 auto',
    padding: '1.5rem 1rem',
    boxSizing: 'border-box',
  },
  footer: {
    backgroundColor: '#1e293b',
    color: '#cbd5e1',
    padding: '1rem',
    marginTop: 'auto',
  },
  footerInner: {
    maxWidth: '1120px',
    margin: '0 auto',
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: '0.5rem',
  },
  footerText: {
    margin: 0,
    fontSize: '0.9rem',
  },
  footerSub: {
    margin: 0,
    fontSize: '0.85rem',
    color: '#94a3b8',
  },
};