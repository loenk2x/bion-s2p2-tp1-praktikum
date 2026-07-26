import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Register from './Register';
import { AuthProvider } from '../context/AuthContext';
import * as authApi from '../api/auth';

jest.mock('../api/auth');

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={['/daftar']}>
      <AuthProvider>
        <Register />
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  jest.clearAllMocks();
});

test('mengirim nama, email, dan password saat pendaftaran berhasil', async () => {
  authApi.register.mockResolvedValue({
    token: 'token-baru',
    user: { id: '2', name: 'Budi', email: 'budi@919.test', role: 'customer' },
  });

  renderRegister();
  userEvent.type(screen.getByLabelText(/nama/i), 'Budi');
  userEvent.type(screen.getByLabelText(/email/i), 'budi@919.test');
  userEvent.type(screen.getByLabelText(/password/i), 'rahasia123');
  userEvent.click(screen.getByRole('button', { name: /daftar/i }));

  await waitFor(() => expect(authApi.register).toHaveBeenCalledTimes(1));
  expect(authApi.register).toHaveBeenCalledWith({
    name: 'Budi',
    email: 'budi@919.test',
    password: 'rahasia123',
  });
});

test('menolak password pendek di sisi klien tanpa memanggil server', async () => {
  renderRegister();
  userEvent.type(screen.getByLabelText(/nama/i), 'Budi');
  userEvent.type(screen.getByLabelText(/email/i), 'budi@919.test');
  userEvent.type(screen.getByLabelText(/password/i), 'pendek');
  userEvent.click(screen.getByRole('button', { name: /daftar/i }));

  // Teks dibuat spesifik supaya tidak ikut cocok dengan petunjuk di bawah
  // field password yang berbunyi mirip.
  expect(await screen.findByText('Password minimal 8 karakter.')).toBeInTheDocument();
  expect(authApi.register).not.toHaveBeenCalled();
});

test('menampilkan pesan galat saat email sudah terdaftar', async () => {
  authApi.register.mockRejectedValue({ response: { data: { error: 'Email sudah terdaftar' } } });

  renderRegister();
  userEvent.type(screen.getByLabelText(/nama/i), 'Budi');
  userEvent.type(screen.getByLabelText(/email/i), 'budi@919.test');
  userEvent.type(screen.getByLabelText(/password/i), 'rahasia123');
  userEvent.click(screen.getByRole('button', { name: /daftar/i }));

  expect(await screen.findByText(/email sudah terdaftar/i)).toBeInTheDocument();
});
