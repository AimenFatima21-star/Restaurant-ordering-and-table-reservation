import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem', backgroundColor: '#0f172a', color: 'white' }}>
      <h1>BistroDesk</h1>
      
      <div style={{ display: 'flex', gap: '1rem' }}>
        <Link to="/menu" style={{ color: 'white' }}>Menu</Link>
        {user && <Link to="/reservations" style={{ color: 'white' }}>Reservations</Link>}
        {user && <Link to="/orders" style={{ color: 'white' }}>Orders</Link>}
        {user?.role === 'admin' && <Link to="/admin" style={{ color: 'white' }}>Admin Menu</Link>}
      </div>

      <div>
        {user ? (
          <button onClick={handleLogout}>Logout</button>
        ) : (
          <Link to="/login"><button>Login</button></Link>
        )}
      </div>
    </nav>
  );
}