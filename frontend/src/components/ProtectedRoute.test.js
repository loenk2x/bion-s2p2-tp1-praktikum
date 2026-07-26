import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AuthContext from '../context/AuthContext';

// Nilai context dipalsukan langsung supaya tes ini hanya menguji aturan akses,
// bukan alur login-nya.
function renderWithAuth(auth, { requireRole, path = '/admin' } = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={auth}>
        <Routes>
          <Route path="/masuk" element={<p>Halaman Masuk</p>} />
          <Route
            path={path}
            element={
              <ProtectedRoute requireRole={requireRole}>
                <p>Isi rahasia</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

const anonymous = { user: null, status: 'anonymous' };
const customer = { user: { name: 'Budi', role: 'customer' }, status: 'authenticated' };
const admin = { user: { name: 'Admin', role: 'admin' }, status: 'authenticated' };

test('mengarahkan pengunjung yang belum login ke halaman masuk', () => {
  renderWithAuth(anonymous);
  expect(screen.getByText('Halaman Masuk')).toBeInTheDocument();
  expect(screen.queryByText('Isi rahasia')).not.toBeInTheDocument();
});

test('menunggu selagi sesi lama diperiksa, tanpa menendang user', () => {
  renderWithAuth({ user: null, status: 'loading' });
  expect(screen.getByText(/memeriksa sesi/i)).toBeInTheDocument();
  expect(screen.queryByText('Halaman Masuk')).not.toBeInTheDocument();
});

test('meloloskan user yang sudah login saat tidak ada syarat role', () => {
  renderWithAuth(customer, { path: '/akun' });
  expect(screen.getByText('Isi rahasia')).toBeInTheDocument();
});

test('menolak customer di halaman khusus admin tanpa melempar ke halaman masuk', () => {
  renderWithAuth(customer, { requireRole: 'admin' });
  expect(screen.getByRole('heading', { name: /akses ditolak/i })).toBeInTheDocument();
  expect(screen.queryByText('Halaman Masuk')).not.toBeInTheDocument();
  expect(screen.queryByText('Isi rahasia')).not.toBeInTheDocument();
});

test('meloloskan admin di halaman khusus admin', () => {
  renderWithAuth(admin, { requireRole: 'admin' });
  expect(screen.getByText('Isi rahasia')).toBeInTheDocument();
});
