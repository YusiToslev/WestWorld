import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isStaff, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded px-2.5 py-1 text-sm font-medium ${
      isActive ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`;

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link to="/" className="mr-3 text-lg font-bold text-gray-900">
            WestWorld
          </Link>
          <NavLink to="/" end className={navLinkClass}>
            Catalog
          </NavLink>
          {user && (
            <>
              <NavLink to="/favorites" className={navLinkClass}>
                Favorites
              </NavLink>
              <NavLink to="/cart" className={navLinkClass}>
                Cart
              </NavLink>
              <NavLink to="/orders" className={navLinkClass}>
                My Orders
              </NavLink>
              <NavLink to="/profile" className={navLinkClass}>
                Profile
              </NavLink>
            </>
          )}
          {isStaff && (
            <NavLink to="/admin" className={navLinkClass}>
              Management
            </NavLink>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="text-gray-600">
                {user.fullName} <span className="text-xs text-gray-400">({user.role})</span>
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="cursor-pointer rounded border border-gray-300 bg-white px-3 py-1 font-medium text-gray-700 hover:bg-gray-100"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Login
              </NavLink>
              <NavLink
                to="/register"
                className="rounded bg-gray-900 px-3 py-1 font-medium text-white hover:bg-gray-800"
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}