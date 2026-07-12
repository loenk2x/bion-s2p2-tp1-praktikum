# 919 Nineteen — Toko Sepatu Olahraga

Aplikasi e-commerce sederhana bertema sepatu olahraga. Terdiri dari halaman
Beranda, Daftar Produk, Detail Produk, dan halaman Admin untuk mengelola produk.

## Teknologi

- **Frontend:** React (Create React App), React Router, Axios
- **Backend:** Express.js (REST API)
- **Database:** MongoDB (Mongoose)

## Fitur

- Beranda dengan banner, shortcut kategori, dan produk unggulan.
- Daftar produk dengan filter kategori & brand serta urut berdasarkan harga.
- Detail produk dengan pilihan warna dan ukuran beserta stok.
- Halaman admin untuk menambah, mengubah, dan menghapus produk.

## Struktur Folder

```
frontend/            Aplikasi React
backend/             API Express + MongoDB
mongo-data/          File data MongoDB (sudah berisi data awal)
mongo-dump.archive   Cadangan data (mongodump) untuk dipulihkan bila perlu
docker-compose.yml   Menjalankan mongo + backend + frontend
```

## Menjalankan dengan Docker

Cara termudah, cukup Docker terpasang:

```
docker compose up --build
```

Buka `http://localhost:3000`.

> **Data awal sudah termasuk.** Folder `mongo-data/` dalam paket distribusi
> sudah berisi produk contoh, jadi aplikasi langsung terisi tanpa langkah
> tambahan. **Seed bersifat opsional.** Jalankan perintah berikut hanya bila
> ingin mengatur ulang data ke kondisi awal:
>
> ```
> docker compose exec backend node seed.js
> ```

## Memulihkan Data dari mongodump

Jika data tidak muncul (mis. folder `mongo-data/` bermasalah saat dipindah antar
komputer), pulihkan dari arsip cadangan `mongo-dump.archive`:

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
