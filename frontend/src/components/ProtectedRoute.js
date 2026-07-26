import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// requireRole opsional. Tanpa itu, cukup login apa pun (customer atau admin).
function ProtectedRoute({ children, requireRole }) {
  const { user, status } = useAuth();
  const location = useLocation();

  // Token lama masih diverifikasi ke server - jangan menendang user dulu.
  if (status === 'loading') {
    return <p className="state-message">Memeriksa sesi...</p>;
  }

  if (status !== 'authenticated') {
    // state.from dipakai halaman Masuk untuk mengembalikan user ke tujuan awal.
    return <Navigate to="/masuk" replace state={{ from: location.pathname }} />;
  }

  // Sudah login tapi role kurang: tampilkan penolakan, bukan redirect ke
  // halaman masuk - kalau di-redirect, ini terlihat seperti login yang gagal.
  if (requireRole && user?.role !== requireRole) {
    return (
      <div className="container page">
        <h1 className="page-title">Akses ditolak</h1>
        <p className="page-subtitle">
          Halaman ini khusus admin. Akun kamu terdaftar sebagai {user?.role}.
        </p>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
