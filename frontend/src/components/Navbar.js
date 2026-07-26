import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/navbar.css';

function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  const activeClass = ({ isActive }) => (isActive ? 'active' : '');

  return (
    <header className="navbar">
      <Link to="/" className="navbar__brand">
        <img src="/assets/logo/919-nineteen.svg" alt="919 Nineteen" className="navbar__logo" />
      </Link>
      <nav className="navbar__nav">
        <NavLink to="/" end className={activeClass}>
          Beranda
        </NavLink>
        <NavLink to="/produk" className={activeClass}>
          Produk
        </NavLink>
        {/* Link Admin hanya untuk role admin - customer tidak perlu melihat
            pintu yang tetap akan ditolak. */}
        {isAdmin && (
          <NavLink to="/admin" className={activeClass}>
            Admin
          </NavLink>
        )}
        {isAuthenticated ? (
          <>
            <NavLink to="/akun" className={activeClass}>
              {user.name}
            </NavLink>
            <button type="button" className="navbar__logout" onClick={handleLogout}>
              Keluar
            </button>
          </>
        ) : (
          <>
            <NavLink to="/masuk" className={activeClass}>
              Masuk
            </NavLink>
            <NavLink to="/daftar" className={activeClass}>
              Daftar
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
