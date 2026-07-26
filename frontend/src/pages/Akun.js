import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

function formatTanggal(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const ROLE_LABEL = {
  admin: 'Admin',
  customer: 'Pelanggan',
};

function Akun() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="container page auth-page">
      <h1 className="page-title">Akun Saya</h1>
      <p className="page-subtitle">Data akun yang tersimpan di 919 Nineteen.</p>

      <dl className="akun-detail">
        <div>
          <dt>Nama</dt>
          <dd>{user.name}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>Tipe akun</dt>
          <dd>{ROLE_LABEL[user.role] || user.role}</dd>
        </div>
        <div>
          <dt>Bergabung</dt>
          <dd>{formatTanggal(user.createdAt)}</dd>
        </div>
      </dl>

      <div className="akun-actions">
        {user.role === 'admin' && (
          <Link to="/admin" className="btn btn-secondary">
            Buka halaman Admin
          </Link>
        )}
        <button type="button" className="btn btn-danger" onClick={handleLogout}>
          Keluar
        </button>
      </div>
    </div>
  );
}

export default Akun;
