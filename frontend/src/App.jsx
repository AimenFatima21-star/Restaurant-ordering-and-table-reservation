import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import MenuPage from './pages/MenuPage';
import RegisterPage from './pages/RegisterPage';

// Inside <Routes>:
<Route
  path="/register"
  element={
    <Layout>
      <RegisterPage />
    </Layout>
  }
/>
<Route
  path="/reservations"
  element={
    <ProtectedRoute allowedRoles={['customer']}>
      <Layout><Reservations /></Layout>
    </ProtectedRoute>
  }
/>
<Route
  path="/orders"
  element={
    <ProtectedRoute allowedRoles={['customer']}>
      <Layout><MyOrders /></Layout>
    </ProtectedRoute>
  }
/>
<Route
  path="/waiter"
  element={
    <ProtectedRoute allowedRoles={['waiter', 'admin']}>
      <Layout><WaiterDashboard /></Layout>
    </ProtectedRoute>
  }
/>
<Route
  path="/kitchen"
  element={
    <ProtectedRoute allowedRoles={['kitchen', 'admin']}>
      <Layout><KitchenDashboard /></Layout>
    </ProtectedRoute>
  }
/>
<Route
  path="/admin"
  element={
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout><AdminDashboard /></Layout>
    </ProtectedRoute>
  }
/>
function Dashboard() {
  const { user } = useAuth();
  return (
    <section>
      <h1>Welcome{user?.name ? `, ${user.name}` : ''}!</h1>
      <p>Select a section from the navigation bar to get started.</p>
    </section>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <Layout>
                <LoginPage />
              </Layout>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/menu"
            element={
              <ProtectedRoute>
                <Layout>
                  <MenuPage />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;