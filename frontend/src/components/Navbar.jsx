import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav>
      <Link to="/">Menu</Link>

      {isAuthenticated && role === 'customer' && (
        <>
          <Link to="/reservations">Reservations</Link>
          <Link to="/orders">My Orders</Link>
        </>
      )}

      {isAuthenticated && role === 'waiter' && (
        <>
          <Link to="/tables">Tables & Reservations</Link>
          <Link to="/orders">Orders</Link>
          <Link to="/billing">Billing</Link>
        </>
      )}

      {isAuthenticated && role === 'kitchen' && (
        <Link to="/kitchen">Kitchen Queue</Link>
      )}

      {isAuthenticated && role === 'admin' && (
        <>
          <Link to="/admin/menu">Manage Menu</Link>
          <Link to="/admin/tables">Manage Tables</Link>
          <Link to="/admin/staff">Staff</Link>
          <Link to="/billing">Billing</Link>
        </>
      )}

      {!isAuthenticated ? (
        <>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </>
      ) : (
        <span>
          {user?.name} ({role}) <button onClick={handleLogout}>Logout</button>
        </span>
      )}
    </nav>
  );
}