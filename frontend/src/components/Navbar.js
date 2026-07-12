import { NavLink, Link } from 'react-router-dom';
import '../styles/navbar.css';

function Navbar() {
  return (
    <header className="navbar">
      <Link to="/" className="navbar__brand">
        <img src="/assets/logo/919-nineteen.svg" alt="919 Nineteen" className="navbar__logo" />
      </Link>
      <nav className="navbar__nav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          Beranda
        </NavLink>
        <NavLink to="/produk" className={({ isActive }) => (isActive ? 'active' : '')}>
          Produk
        </NavLink>
        <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
          Admin
        </NavLink>
      </nav>
    </header>
  );
}

export default Navbar;
