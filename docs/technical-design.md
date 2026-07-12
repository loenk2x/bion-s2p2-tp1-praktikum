# Technical Design — 919 Nineteen (Toko Sepatu Olahraga)

Aplikasi e-commerce sederhana bertema sepatu olahraga. Semua teks UI dalam
Bahasa Indonesia. Referensi tampilan: 910.id (disederhanakan ke lingkup di
bawah). Logo diganti menjadi **"919 Nineteen"**.

## 1. Lingkup

Halaman:
- **Beranda** — hero banner + shortcut kategori + grid produk unggulan (hanya `isFeatured`).
- **Daftar Produk** — grid produk dengan filter kategori/brand + sort harga (produk unggulan tampil di atas).
- **Detail Produk** — galeri per-warna, pilih warna → pilih ukuran → stok/harga.
- **Admin** — tabel produk + form tambah/edit (dengan editor warna & ukuran, penanda unggulan) + hapus. Tanpa login.

Non-lingkup: keranjang, checkout, pembayaran, akun user, autentikasi.

## 2. Arsitektur

```
/frontend           React (Create React App) + React Router + Axios
/backend            Express + Mongoose (MongoDB)
docker-compose.yml  orkestrasi: mongo + backend + frontend
```

- Frontend memanggil backend via Axios ke REST API.
- Backend menyimpan data di MongoDB.
- Gambar produk = file statis di `frontend/public/assets/products/`, dirujuk lewat path relatif (mis. `/assets/products/rev7-black-1.jpg`). Backend hanya menyimpan string path-nya.

Port default: backend `5000`, frontend CRA `3000`. CORS diaktifkan di backend.

## 3. Model Data (MongoDB / Mongoose)

Struktur **bersarang**: Produk punya banyak warna; tiap warna punya gambar sendiri dan banyak ukuran; tiap ukuran punya stok.

```
Product
  name        String, required
  slug        String, required, unique, immutable   // dihitung saat create dari name + token acak
  brand       String, required        // nama brand fiktif per model, mis. "Haze" | "Yuza" | "Aurorun" | "Geist" | "Kanzaki" | "Fuuto" | "Takashi"
  category    String, required        // "Road" | "Trail" | "Racing"
  description String
  basePrice   Number, required        // Rupiah, integer (mis. 750000)
  isFeatured  Boolean, default false  // produk unggulan (tampil eksklusif di Beranda, di atas pada Daftar Produk)
  colors: [                           // minimal 1
    {
      name    String, required        // "Hitam / Putih"
      images  [String], required      // path relatif ke aset frontend, minimal 1
      sizes: [                        // minimal 1
        {
          size          String, required   // "42"
          stock         Number, default 0
          sku           String
          priceOverride Number, default null  // null → pakai basePrice
        }
      ]
    }
  ]
  createdAt   Date, default now
```

Catatan:
- Harga efektif sebuah ukuran = `priceOverride ?? basePrice`.
- "Variant" yang dipilih user di Detail Produk = kombinasi (warna, ukuran).
- Tidak ada koleksi terpisah untuk warna/ukuran — semua embedded di Product.
- `isFeatured` = penanda produk unggulan. Beranda menampilkan **hanya** produk unggulan; Daftar Produk menampilkan semua tetapi produk unggulan diurutkan di **atas**.
- `slug` = identitas publik di URL (mis. `/produk/ortuseight-ventura-a1b2c3`). Dihitung sekali saat create: `slugify(name) + "-" + token acak 6 karakter`. Bersifat **unik** (index unik + ulang bila bentrok) dan **immutable** (tidak berubah walau `name` diedit). `_id` tetap internal, tidak dipakai di API publik.

## 4. REST API

Semua endpoint di-prefix `/api`. Body & response = **JSON polos** (objek/array
langsung, tanpa wrapper). Error = HTTP status non-2xx + `{ "error": "pesan" }`.

| Method | Path                | Keterangan | Sukses |
|--------|---------------------|------------|--------|
| GET    | `/api/products`       | Daftar produk. Query opsional: `category`, `brand`, `q` (cari nama), `featured` (`true` → hanya produk unggulan), `sort` = `newest`\|`price_asc`\|`price_desc` (default `newest`). Selalu diurutkan **produk unggulan lebih dulu**, lalu `sort`. | `200` |
| GET    | `/api/products/:slug` | Satu produk lengkap dengan colors, dicari berdasarkan `slug`. | `200` (`404` bila tidak ada) |
| POST   | `/api/products`       | Buat produk. Body = objek produk penuh (termasuk `colors[]`). `slug` dihitung server, abaikan `slug` di body. | `201` + produk |
| PUT    | `/api/products/:slug` | Ganti/perbarui produk (dicari via `slug`). Body = objek produk penuh; `slug` tidak berubah. | `200` + produk (`404` bila tidak ada) |
| DELETE | `/api/products/:slug` | Hapus produk (via `slug`). | `204` (tanpa body; `404` bila tidak ada) |
| GET    | `/api/meta`           | `{ "categories": [...], "brands": [...] }` (distinct dari produk) untuk isi filter. | `200` |

Kode status yang dipakai: `200` baca/update, `201` create, `204` delete,
`400` validasi gagal, `404` tidak ditemukan, `500` galat server. Beranda memanggil
`GET /api/products?featured=true`; halaman kategori memanggil `GET /api/products?category=...`
(produk unggulan otomatis di atas).

Contoh response `GET /api/products/:id`:

```json
{
  "_id": "665f...",
  "name": "Ortuseight Ventura",
  "slug": "ortuseight-ventura-a1b2c3",
  "brand": "Ortuseight",
  "category": "Futsal",
  "description": "Sepatu futsal...",
  "basePrice": 420000,
  "colors": [
    {
      "name": "Merah / Hitam",
      "images": ["/assets/products/ventura-red-1.jpg"],
      "sizes": [
        { "size": "39", "stock": 5, "sku": "VEN-RED-39", "priceOverride": null }
      ]
    }
  ],
  "createdAt": "2026-07-01T00:00:00.000Z"
}
```

Validasi minimal di backend: `name`, `brand`, `category`, `basePrice` wajib;
`colors` minimal 1, tiap color punya `name` + minimal 1 image + minimal 1 size.
Bila gagal → 400 + `{ error }`.

## 5. Struktur Folder & Fungsi

### Backend (`/backend`)

```
backend/
  package.json
  .env                 # MONGO_URI, PORT
  server.js            # setup express, cors, json, mount routes, connectDB
  db.js                # connectDB()
  models/
    Product.js         # schema Mongoose bersarang
  controllers/
    productController.js
  routes/
    products.js        # router: hubungkan path → controller
  utils/
    slug.js            # generateSlug(name)
  data/
    catalog.json       # katalog 10 produk (dari Fase 0), sumber seed.js
  seed.js              # isi DB dengan produk contoh
  tests/               # Jest + Supertest + mongodb-memory-server
  Dockerfile           # image backend (Node)
```

Fungsi:
- `db.js` → `connectDB()` : konek ke `MONGO_URI`, log status.
- `utils/slug.js` → `generateSlug(name)` : `slugify(name)` + `-` + token acak 6 karakter; controller memastikan unik (ulang bila slug sudah ada).
- `controllers/productController.js`:
  - `getProducts(req, res)` — baca `req.query` (category/brand/q/featured/sort), bangun filter Mongo, urutkan produk unggulan dulu lalu `sort`, kirim array (`200`).
  - `getProductBySlug(req, res)` — cari by `slug`, `404` bila kosong.
  - `createProduct(req, res)` — validasi body, hitung `slug` via `generateSlug(name)` (abaikan slug dari body), buat dokumen, `201`.
  - `updateProduct(req, res)` — cari by `slug`, validasi, perbarui field kecuali `slug`, `findOneAndUpdate({ new: true })`, `404` bila kosong.
  - `deleteProduct(req, res)` — hapus by `slug`, `204` tanpa body (`404` bila tidak ada).
  - `getMeta(req, res)` — `Product.distinct('category')` & `distinct('brand')`.
- `routes/products.js` — daftarkan 6 route ke fungsi controller di atas.
- `server.js` — express, `cors()`, `express.json()`, mount `/api/products` & `/api/meta`, panggil `connectDB()`, `listen(PORT)`.
- `seed.js` — hapus koleksi lalu insert ~10 produk contoh; jalankan `node seed.js`.

### Frontend (`/frontend`)

Dibuat dengan Create React App (`react-scripts`); file JSX berekstensi `.js`.

```
frontend/
  package.json
  public/
    index.html
    assets/
      logo/ 919-nineteen.png
      products/ ...gambar...
      banner/ ...hero...
  src/
    index.js               # ReactDOM.render(<App/>)
    App.js                 # <BrowserRouter> + <Routes>
    api/
      client.js            # instance axios (baseURL)
      products.js          # fungsi per-endpoint
    utils/
      format.js            # formatRupiah()
    components/
      Navbar.js
      Footer.js
      ProductCard.js
      ProductGrid.js       # CSS grid
      CategoryShortcuts.js  # shortcut kategori di Beranda
      ColorPicker.js
      SizePicker.js
      VariantEditor.js     # dipakai di Admin
    pages/
      Beranda.js
      DaftarProduk.js
      DetailProduk.js
      Admin.js
    styles/
      *.css                # flexbox untuk layout umum, grid untuk produk
  Dockerfile               # image frontend (build + serve statis)
```

Fungsi di `src/api/products.js` (thin wrapper Axios, satu fungsi per endpoint):
- `fetchProducts(params)` → `GET /api/products` dengan query params.
- `fetchProduct(slug)` → `GET /api/products/:slug`.
- `createProduct(data)` → `POST /api/products`.
- `updateProduct(slug, data)` → `PUT /api/products/:slug`.
- `deleteProduct(slug)` → `DELETE /api/products/:slug`.
- `fetchMeta()` → `GET /api/meta`.

`src/utils/format.js`:
- `formatRupiah(number)` → string `"Rp750.000"` (pakai `toLocaleString('id-ID')`).

Komponen (props utama):
- `Navbar` — logo "919 Nineteen" + link Beranda / Produk / Admin.
- `Footer` — info toko sederhana.
- `ProductCard({ product })` — gambar warna pertama, nama, brand, `formatRupiah(basePrice)`, link ke `/produk/:slug`.
- `ProductGrid({ products })` — bungkus kartu dalam CSS grid.
- `CategoryShortcuts({ categories })` — daftar shortcut kategori di Beranda, link ke Daftar Produk dengan filter kategori.
- `ColorPicker({ colors, value, onChange })` — pilih warna (ganti galeri).
- `SizePicker({ sizes, value, onChange })` — pilih ukuran, tampilkan stok.
- `VariantEditor({ colors, onChange })` — tambah/hapus warna & ukuran di form admin.

Halaman:
- `Beranda` — panggil `fetchProducts({ featured: true })` (produk unggulan) + `fetchMeta()`; tampilkan hero + `CategoryShortcuts` + grid.
- `DaftarProduk` — panggil `fetchMeta()` + `fetchProducts(params)`; filter kategori/brand + sort harga via state; render `ProductGrid` (produk unggulan sudah di atas dari server).
- `DetailProduk` — baca `:slug` dari route, `fetchProduct(slug)`; state warna & ukuran terpilih; galeri + `ColorPicker` + `SizePicker` + harga/stok.
- `Admin` — `fetchProducts()` untuk tabel; form create/edit pakai `VariantEditor` (termasuk toggle `isFeatured`); `deleteProduct` dengan konfirmasi.

## 6. Styling / UI

- Layout umum (Navbar, halaman, form) → **CSS flexbox**.
- Grid produk (Beranda, Daftar Produk) → **CSS grid** responsif (`repeat(auto-fill, minmax(...))`).
- Gaya mengikuti 910.id: navbar putih bersih, kartu produk minimalis, aksen warna berani. Logo teks/gambar "919 Nineteen".
- CSS polos per komponen/halaman di `src/styles/` (tanpa framework CSS).

## 7. Aset Gambar

- Ambil gambar produk & banner dari 910.id untuk keperluan demo kelas (audiens kecil & terbatas).
- Logo diganti menjadi "919 Nineteen".
- Gambar disimpan di `frontend/public/assets/...` dan dirujuk via path relatif; path itulah yang disimpan di field `images` produk (dipakai di `seed.js`).
- **Ukuran responsif.** Sumber asli (910.id) berupa PNG/JPG 2000×2000 (~825KB
  rata-rata, total 65MB untuk 80 foto) — jauh lebih besar dari ukuran
  tampil sebenarnya (~345px di grid produk, ~520px di galeri detail).
  Diproses jadi 3 tingkat resolusi WebP per foto: `-480.webp`, `-800.webp`,
  `-1200.webp` (mis. `hitam-biru-navy-1-1200.webp`). Field `images` di
  `catalog.json`/DB menyimpan path tingkat **1200w** (kanonis/fallback);
  frontend (`utils/responsiveImage.js`) menurunkan `srcSet` dua tingkat
  lain lewat konvensi penamaan tanpa perlu skema tambahan di DB. Total
  ketiga tingkat gabungan ≈ 8.5MB (turun 87% dari sumber), dan karena
  browser hanya mengunduh satu tingkat yang sesuai lewat `srcSet`, beban
  nyata per halaman jauh lebih kecil lagi (mis. Beranda: ~49KB untuk 4
  foto produk). Foto asli 2000×2000 diarsipkan di `assets-staging/products/`
  (tidak ikut ke `frontend/public/`) sebagai master bila perlu generate
  ulang tingkat resolusi lain nanti.

## 8. Katalog Contoh (~10 produk)

Kategori: **Road, Trail, Racing** (sub-kategori sepatu lari). Brand: **7 nama
brand fiktif** — Takashi, Geist, Haze, Yuza, Kanzaki, Fuuto, Aurorun (Haze dan
Yuza masing-masing punya beberapa model). Data final (nama, harga, kategori,
warna, gambar) sudah disiapkan di Fase 0 dan tersimpan di
`backend/data/catalog.json` (dipindahkan dari `assets-staging/` karena seed
berjalan di dalam image Docker backend, yang build context-nya tidak
mencakup folder di luar `/backend`); `brand` diturunkan dari kata pertama
tiap nama produk (mis. "Haze Aegis" → brand `Haze`, model `Aegis`), sisanya
dipakai sebagai bagian nama produk saat mengisi `seed.js`.

## 9. Docker Compose

`docker-compose.yml` di root menjalankan tiga service:

- **mongo** — image resmi `mongo`, port `27017`. Data di-**bind-mount** ke folder di dalam repo: `./mongo-data:/data/db` (dipakai sebagai runtime state lokal, bukan bukan named/anonymous volume yang tersembunyi di storage Docker).
- **backend** — build dari `backend/Dockerfile`, `MONGO_URI` menunjuk ke service `mongo`, port `5000`, `depends_on: mongo`.
- **frontend** — build dari `frontend/Dockerfile` (build CRA lalu serve statis), port `3000`.

Variabel lingkungan via `docker-compose.yml`:
- backend: `MONGO_URI=mongodb://mongo:27017/nineteen_shop`, `PORT=5000`.

Distribusi data — **hanya lewat `mongodump`**, bind-mount tidak ikut git:
- `./mongo-data/` — **di-ignore git**. File WiredTiger mentah ternyata
  ~200MB bahkan untuk 10 dokumen seed (MongoDB pre-alokasi file journal),
  jadi tidak pantas masuk repo, dan juga rewel bila dipindah antar-OS/arsitektur.
  Folder ini dibuat otomatis oleh Docker saat `mongo` pertama kali jalan dan
  murni jadi runtime state lokal developer.
- **`mongodump`** `./mongo-dump.archive` (8KB, gzip) — **satu-satunya** artefak
  data yang didistribusikan lewat git. Dipulihkan dengan `mongorestore`
  (langkah di README) setelah `docker compose up`, atau jalankan `seed.js`
  ulang untuk menghasilkan data segar (stok/SKU acak baru tiap kali).

Membuat arsip dump (saat menyiapkan distribusi):
```
docker compose exec -T mongo mongodump --archive --gzip --db nineteen_shop > mongo-dump.archive
```

Memulihkan dari arsip dump:
```
docker compose exec -T mongo mongorestore --archive --gzip --drop < mongo-dump.archive
```

Menjalankan seluruh stack:
```
docker compose up --build
```
Database kosong di awal (`mongo-data/` tidak ikut git) — isi dengan
`mongorestore` dari `mongo-dump.archive` atau `docker compose exec backend node seed.js`
(langkah lengkap di README).

Menjalankan tanpa Docker tetap didukung (lihat README): backend & frontend dijalankan manual, MongoDB lokal.

## 10. Pengujian

- **Backend** (`backend/tests/`) — Jest + Supertest, DB via `mongodb-memory-server`
  (in-memory, tidak perlu MongoDB lokal/Atlas untuk menjalankan tes). Cakupan:
  unit test util (mis. `generateSlug`), integration test controller/route via
  Supertest terhadap DB in-memory. Jalankan: `cd backend && npm test`.
- **Frontend** (`frontend/src/**/*.test.js`) — Jest + React Testing Library
  (bawaan Create React App). Cakupan: render komponen kunci (`ProductCard`,
  `ColorPicker`, `SizePicker`, dst.) dan util (`formatRupiah`). Jalankan:
  `cd frontend && npm test` (`CI=true npm test` untuk sekali jalan).
- **Gate per fase**: lihat `docs/plan.md` bagian "Proses Pengujian" — tes
  dijalankan sebelum dan sesudah tiap fase implementasi.
