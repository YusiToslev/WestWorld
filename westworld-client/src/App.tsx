import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

function Placeholder({ title }: { title: string }) {
  return (
    <div className="container">
      <h2>{title}</h2>
      <p className="muted">Coming in the next step.</p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <main className="container">
          <Routes>
            <Route path="/" element={<Placeholder title="Product Catalog" />} />
            <Route path="/products/:id" element={<Placeholder title="Product Details" />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/favorites"
              element={
                <ProtectedRoute>
                  <Placeholder title="Favorites" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cart"
              element={
                <ProtectedRoute>
                  <Placeholder title="Shopping Cart" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <Placeholder title="My Orders" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Placeholder title="Profile & Addresses" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['Administrator', 'Employee']}>
                  <Placeholder title="Management Panel" />
                </ProtectedRoute>
              }
            />

            <Route
              path="*"
              element={
                <div className="card">
                  <h2>404 - Page Not Found</h2>
                  <p className="muted">The page you are looking for does not exist.</p>
                </div>
              }
            />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}