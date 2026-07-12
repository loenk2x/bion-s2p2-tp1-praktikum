# 919 Nineteen — Toko Sepatu Olahraga

Aplikasi e-commerce sederhana bertema sepatu olahraga. Terdiri dari halaman
Beranda, Daftar Produk, Detail Produk, dan halaman Admin untuk mengelola produk.

## Teknologi

- **Frontend:** React (Create React App), React Router, Axios
- **Backend:** Express.js (REST API)
- **Database:** MongoDB (Mongoose)

## Fitur

- Beranda dengan banner, shortcut kategori, dan produk unggulan. (`/`)
- Daftar produk dengan filter kategori & brand serta urut berdasarkan harga. (`/produk`)
- Detail produk dengan pilihan warna dan ukuran beserta stok. (`/produk/:slug`)
- Halaman admin untuk menambah, mengubah, dan menghapus produk. (`/admin`, tanpa login)

## Struktur Folder

```
frontend/            Aplikasi React
backend/             API Express + MongoDB
mongo-data/          File data MongoDB lokal (tidak ikut git, dibuat otomatis oleh Docker)
mongo-dump.archive   Cadangan data (mongodump) — ini yang didistribusikan lewat git
docker-compose.yml   Menjalankan mongo + backend + frontend
```

## Menjalankan dengan Docker

Cara termudah, cukup Docker terpasang:

```
docker compose up --build
```

Buka `http://localhost:3000`.

> **Database kosong di awal.** `mongo-data/` tidak ikut didistribusikan (file
> WiredTiger mentah ~200MB untuk 10 produk, tidak pantas masuk git — lihat
> `docs/technical-design.md` §9). Isi data dengan salah satu:
>
> ```
> # opsi 1: pulihkan dari cadangan (cepat, data pasti sama persis)
> docker compose exec -T mongo mongorestore --archive --gzip --drop < mongo-dump.archive
>
> # opsi 2: seed ulang dari katalog (menghasilkan stok/SKU acak baru)
> docker compose exec backend node seed.js
> ```

## Memulihkan Data dari mongodump

Untuk mengisi database (lihat opsi 1 di atas), atau bila `mongo-data/` lokal
bermasalah, pulihkan dari arsip cadangan `mongo-dump.archive`:

```
docker compose up -d mongo
docker compose exec -T mongo mongorestore --archive --gzip --drop < mongo-dump.archive
```

Tanpa Docker (MongoDB lokal):

```
mongorestore --archive=mongo-dump.archive --gzip --drop
```

## Membuat mongodump

Untuk memperbarui arsip cadangan sebelum mendistribusikan ulang proyek (mis.
setelah data berubah), buat `mongo-dump.archive` dari data saat ini:

Dengan Docker:

```
docker compose exec -T mongo mongodump --archive --gzip --db nineteen_shop > mongo-dump.archive
```

Tanpa Docker (MongoDB lokal):

```
mongodump --archive=mongo-dump.archive --gzip --db nineteen_shop
```

## Menjalankan Manual

### Prasyarat

- Node.js
- MongoDB berjalan di lokal (`mongodb://localhost:27017/nineteen_shop`)

### Backend

```
cd backend
npm install
node seed.js        # isi database dengan produk contoh
npm run dev         # jalan di http://localhost:5000
```

### Frontend

```
cd frontend
npm install
npm start           # jalan di http://localhost:3000
```

Buka `http://localhost:3000` di browser. Halaman admin ada di `/admin`.

## Pengujian

```
# backend — Jest + Supertest + mongodb-memory-server (tidak perlu MongoDB lokal)
cd backend
npm test

# frontend — Jest + React Testing Library (bawaan Create React App)
cd frontend
npm test          # mode watch interaktif
CI=true npm test  # sekali jalan, untuk CI
```

Detail proses & gate per fase ada di `docs/plan.md` bagian "Proses Pengujian".
