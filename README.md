# 919 Nineteen — Toko Sepatu Lari

Aplikasi e-commerce sederhana untuk toko sepatu lari, dengan halaman Beranda,
Daftar Produk, Detail Produk, dan Admin untuk mengelola produk.

## Fitur

- Beranda dengan banner, shortcut kategori, dan produk unggulan (`/`)
- Daftar produk dengan filter kategori & brand serta urut berdasarkan harga (`/produk`)
- Detail produk dengan pilihan warna dan ukuran beserta stok (`/produk/:slug`)
- Admin untuk menambah, mengubah, dan menghapus produk (`/admin`)

## Teknologi

- **Frontend:** React (Create React App), React Router, Axios
- **Backend:** Express.js (REST API)
- **Database:** MongoDB (Mongoose)

## Struktur Proyek

```
frontend/            Aplikasi React
backend/             API Express + MongoDB
mongo-dump.archive   Cadangan data awal
docker-compose.yml   Menjalankan mongo + backend + frontend
```

## Menjalankan dengan Docker

Prasyarat: Docker terpasang.

```
docker compose up --build
```

Buka `http://localhost:3000` di browser. Halaman admin ada di `/admin`.

### Mengisi Data Awal

```
docker compose exec -T mongo mongorestore --archive --gzip --drop < mongo-dump.archive
```

Atau isi dengan data contoh baru:

```
docker compose exec backend node seed.js
```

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

### Mengisi Data Awal

Dari folder root proyek (bukan `backend/`):

```
mongorestore --archive=mongo-dump.archive --gzip --drop
```

Atau isi dengan data contoh baru:

```
cd backend
node seed.js
```

### Frontend

```
cd frontend
npm install
npm start           # jalan di http://localhost:3000
```

## Pengujian

```
# backend
cd backend
npm test

# frontend
cd frontend
npm test
```
