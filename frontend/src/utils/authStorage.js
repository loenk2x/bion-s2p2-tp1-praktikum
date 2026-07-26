// Satu-satunya tempat yang menyentuh localStorage untuk token, supaya kalau
// cara penyimpanannya berubah cukup berkas ini yang diubah.
const TOKEN_KEY = 'nineteen_token';

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch (err) {
    // localStorage bisa dilarang (mode privat di sebagian browser).
    return null;
  }
}

export function setToken(token) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch (err) {
    // Diabaikan: sesi tetap jalan sampai halaman ditutup.
  }
}

export function clearToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch (err) {
    // Diabaikan.
  }
}

export { TOKEN_KEY };
