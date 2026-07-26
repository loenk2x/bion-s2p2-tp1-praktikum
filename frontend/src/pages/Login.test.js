import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login';
import { AuthProvider } from '../context/AuthContext';
import * as authApi from '../api/auth';

jest.mock('../api/auth');

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/masuk']}>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  jest.clearAllMocks();
});

test('menampilkan field email dan password', () => {
  renderLogin();
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
});

test('field password memakai type password sehingga tidak terbaca layar', () => {
  renderLogin();
  expect(screen.getByLabelText(/password/i)).toHaveAttribute('type', 'password');
});

test('mengirim kredensial dan menyimpan token saat login berhasil', async () => {
  authApi.login.mockResolvedValue({
    token: 'token-abc',
    user: { id: '1', name: 'Rina', email: 'rina@919.test', role: 'customer' },
  });

  renderLogin();
  userEvent.type(screen.getByLabelText(/email/i), 'rina@919.test');
  userEvent.type(screen.getByLabelText(/password/i), 'rahasia123');
  userEvent.click(screen.getByRole('button', { name: /masuk/i }));

  await waitFor(() => expect(authApi.login).toHaveBeenCalledTimes(1));
  expect(authApi.login).toHaveBeenCalledWith({
    email: 'rina@919.test',
    password: 'rahasia123',
  });
  await waitFor(() => expect(window.localStorage.getItem('nineteen_token')).toBe('token-abc'));
});

test('menampilkan pesan galat dari server saat kredensial salah', async () => {
  authApi.login.mockRejectedValue({ response: { data: { error: 'Email atau password salah' } } });

  renderLogin();
  userEvent.type(screen.getByLabelText(/email/i), 'rina@919.test');
  userEvent.type(screen.getByLabelText(/password/i), 'salah');
  userEvent.click(screen.getByRole('button', { name: /masuk/i }));

  expect(await screen.findByText(/email atau password salah/i)).toBeInTheDocument();
  expect(window.localStorage.getItem('nineteen_token')).toBeNull();
});
