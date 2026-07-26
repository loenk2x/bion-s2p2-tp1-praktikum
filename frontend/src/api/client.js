import axios from 'axios';
import { getToken, clearToken } from '../utils/authStorage';

// Di produksi (Netlify) frontend dan backend ada di host yang berbeda, jadi
// REACT_APP_API_URL wajib diisi saat build - Create React App menanamkan nilai
// ini ke dalam bundle dan tidak membacanya lagi saat runtime.
//
// Fallback di bawah hanya untuk development: turunkan host dari alamat halaman
// supaya tetap jalan lewat localhost, IP LAN, maupun Tailscale.
const devBaseURL = `${window.location.protocol}//${window.location.hostname}:5000/api`;

const client = axios.create({
  baseURL: process.env.REACT_APP_API_URL || devBaseURL,
});

// Dipasang oleh AuthContext. Dipakai saat server menolak token supaya sesi di
// frontend ikut dibersihkan alih-alih gagal diam-diam.
let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Endpoint ini memang menjawab 401 untuk kredensial salah - itu bukan sesi
// kedaluwarsa, jadi jangan memicu logout global.
const CREDENTIAL_PATHS = ['/auth/login', '/auth/register'];

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isCredentialCheck = CREDENTIAL_PATHS.some((path) => url.includes(path));

    if (status === 401 && !isCredentialCheck) {
      clearToken();
      if (onUnauthorized) onUnauthorized();
    }
    return Promise.reject(error);
  }
);

export default client;
