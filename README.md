# 919 Nineteen — Toko Sepatu Lari

Aplikasi e-commerce sederhana untuk toko sepatu lari, dengan halaman Beranda,
Daftar Produk, Detail Produk, akun (Masuk/Daftar/Akun Saya), dan Admin untuk
mengelola produk.

## Fitur

- Beranda dengan banner, shortcut kategori, dan produk unggulan (`/`)
- Daftar produk dengan filter kategori & brand serta urut berdasarkan harga (`/produk`)
- Detail produk dengan pilihan warna dan ukuran beserta stok (`/produk/:slug`)
- Registrasi (`/daftar`) dan login (`/masuk`) — registrasi lewat situs selalu
  membuat akun dengan role `customer`
- Akun Saya (`/akun`) — data akun sendiri, butuh login (role apa pun)
- Admin untuk menambah, mengubah, dan menghapus produk (`/admin`) — butuh
  login dengan role `admin`; akun `customer` yang mencoba membuka halaman ini
  ditolak
- Google Analytics 4 dan LogRocket (perekaman sesi) — nonaktif kecuali
  variabel lingkungan analytics diisi (lihat bagian Environment Variables)

## Teknologi

- **Frontend:** React (Create React App), React Router, Axios, `react-ga4`, `logrocket`
- **Backend:** Express.js (REST API), `bcryptjs` (hash password), `jsonwebtoken` (JWT)
- **Database:** MongoDB (Mongoose)

## Struktur Proyek

```
frontend/            Aplikasi React
backend/             API Express + MongoDB
mongo-dump.archive   Cadangan data awal
docker-compose.yml   Menjalankan mongo + backend + frontend
```

## Menjalankan dengan Docker

Prasyarat: Docker terpasang. `docker-compose.yml` sudah menyertakan nilai
default untuk semua variabel lingkungan yang dibutuhkan backend (lihat bagian
Environment Variables) — tidak perlu berkas `.env` terpisah untuk sekadar
mencoba lewat Docker.

```
docker compose up --build
```

Buka `http://localhost:3000` di browser. Halaman `/admin` **butuh login
sebagai admin** — tanpa login, halaman ini tidak akan menampilkan apa pun
yang berguna (redirect ke halaman Masuk, atau pesan "Akses ditolak" bila
login sebagai `customer`).

### Mengisi Data Awal

```
docker compose exec -T mongo mongorestore --archive --gzip --drop < mongo-dump.archive
```

**Catatan:** `mongo-dump.archive` sudah menyertakan koleksi `users` berisi satu
akun admin, jadi setelah restore kamu langsung bisa masuk sebagai admin dengan
kredensial di bagian "Akun admin" di bawah. Akun baru yang didaftarkan lewat
`/daftar` selalu berrole `customer`, bukan `admin`.

Atau isi dengan data contoh baru sekaligus akun admin:

```
docker compose exec backend node seed.js
```

Perintah ini menghasilkan ~10 produk contoh **dan** satu akun admin (lihat
kredensial default di bagian Environment Variables). Idempoten — dijalankan
berkali-kali tidak menghasilkan admin ganda, tapi produk contoh akan diganti
dengan data segar (stok/SKU acak baru).

## Menjalankan Tanpa Docker

### Prasyarat

- Node.js
- MongoDB berjalan di lokal (`mongodb://localhost:27017/nineteen_shop`)

### Backend

```
cd backend
npm install
cp .env.example .env
npm run dev          # jalan di http://localhost:5000
```

`backend/.env.example` berisi seluruh variabel lingkungan yang dipakai backend
beserta contoh nilainya (lihat bagian Environment Variables) — `cp` di atas
sudah cukup untuk development lokal, tidak perlu isi ulang nilainya.

### Mengisi Data Awal

Dari folder root proyek (bukan `backend/`):

```
mongorestore --archive=mongo-dump.archive --gzip --drop
```

**Catatan:** `mongo-dump.archive` sudah menyertakan koleksi `users` berisi satu
akun admin, jadi setelah restore kamu langsung bisa masuk sebagai admin dengan
kredensial di bagian "Akun admin" di bawah. Akun baru yang didaftarkan lewat
`/daftar` selalu berrole `customer`, bukan `admin`.

Atau isi dengan data contoh baru sekaligus akun admin:

```
cd backend
node seed.js
```

Perintah ini menghasilkan ~10 produk contoh **dan** satu akun admin (lihat
kredensial default di bagian Environment Variables). Idempoten — dijalankan
berkali-kali tidak menghasilkan admin ganda, tapi produk contoh akan diganti
dengan data segar (stok/SKU acak baru).

### Frontend

```
cd frontend
npm install
cp .env.example .env
npm start           # jalan di http://localhost:3000
```

`frontend/.env.example` berisi seluruh variabel lingkungan yang dipakai
frontend (lihat bagian Environment Variables). Untuk development lokal,
mengosongkan semuanya sudah cukup: base URL API fallback ke
`window.location`, dan analytics tetap nonaktif.

## Environment Variables

Contoh lengkap ada di `backend/.env.example` dan `frontend/.env.example`.

**Backend** (`backend/.env`):

| Variabel | Keterangan |
|---|---|
| `MONGO_URI` | Connection string MongoDB. |
| `PORT` | Port server Express (default `5000`). |
| `JWT_SECRET` | Kunci penandatangan JWT. Wajib diisi — server menolak jalan tanpa ini. Pakai string acak panjang di lingkungan nyata. |
| `CORS_ORIGINS` | Origin yang boleh memanggil API, dipisah koma. Kosong = semua origin diizinkan (perilaku development lokal). |
| `ADMIN_NAME` | Nama akun admin yang dibuat `seed.js`. Default `Admin 919`. |
| `ADMIN_EMAIL` | Email akun admin. Default `admin@919nineteen.test`. |
| `ADMIN_PASSWORD` | Password akun admin. Default `admin12345`. |

**Frontend** (`frontend/.env`, dibaca Create React App — hanya variabel
berawalan `REACT_APP_`, ditanam ke bundle **saat build**, bukan saat runtime):

| Variabel | Keterangan |
|---|---|
| `REACT_APP_API_URL` | URL dasar API, termasuk suffix `/api`. Kosong → fallback ke `window.location` (hanya valid untuk development lokal). |
| `REACT_APP_GA_MEASUREMENT_ID` | Measurement ID Google Analytics 4 (format `G-XXXXXXXXXX`). Kosong → Google Analytics nonaktif sama sekali. |
| `REACT_APP_LOGROCKET_APP_ID` | App ID LogRocket untuk perekaman sesi. Kosong → LogRocket nonaktif sama sekali. |

Development lokal dan `npm test` normalnya berjalan tanpa kedua variabel
analytics ini diisi — jadi tidak pernah ada data yang terkirim ke Google
Analytics atau LogRocket kecuali sengaja diisi.

### Akun admin

Login sebagai admin dibuat oleh `seedAdminUser()` di `backend/seed.js`, dari
`ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` (lihat tabel di atas untuk
nilai default). Tanpa menjalankan ini, tidak ada satu pun akun yang bisa
membuka `/admin` — lihat catatan di bagian "Mengisi Data Awal" di atas.
Registrasi lewat `/daftar` **selalu** menghasilkan role `customer`; role
`admin` tidak bisa didapat lewat jalur itu.

## Pengujian

```
# backend
cd backend
npm test

# frontend
cd frontend
npm test
```

Cakupan saat ini: backend 46 tes di 5 berkas tes (termasuk autentikasi:
registrasi, login, `/api/auth/me`, proteksi endpoint tulis produk); frontend
55 tes di 17 berkas tes (termasuk halaman Login/Register, `ProtectedRoute`,
dan modul analytics).
