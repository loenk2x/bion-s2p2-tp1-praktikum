# Technical Design — 919 Nineteen (Toko Sepatu Olahraga)

Aplikasi e-commerce sederhana bertema sepatu olahraga. Semua teks UI dalam
Bahasa Indonesia. Referensi tampilan: 910.id (disederhanakan ke lingkup di
bawah). Logo diganti menjadi **"919 Nineteen"**.

## 1. Lingkup

Halaman:
- **Beranda** (`/`) — hero banner + shortcut kategori + grid produk unggulan (hanya `isFeatured`). Publik.
- **Daftar Produk** (`/produk`) — grid produk dengan filter kategori/brand + sort harga (produk unggulan tampil di atas). Publik.
- **Detail Produk** (`/produk/:slug`) — galeri per-warna, pilih warna → pilih ukuran → stok/harga. Publik.
- **Masuk** (`/masuk`) — form login (email + password). Publik.
- **Daftar** (`/daftar`) — form registrasi (nama, email, password); selalu membuat akun dengan role `customer`. Publik.
- **Akun Saya** (`/akun`) — data akun sendiri (nama, email, tipe akun, tanggal bergabung) + tombol keluar. **Diproteksi**: butuh login, role apa pun (`customer` atau `admin`).
- **Admin** (`/admin`) — tabel produk + form tambah/edit (dengan editor warna & ukuran, penanda unggulan) + hapus. **Diproteksi**: butuh login dengan role `admin`. Customer yang login tetap ditolak (halaman "Akses ditolak" di frontend, `403` di API).

Akun user dan autentikasi kini masuk lingkup — lihat §10 "Autentikasi & Analytics".
Non-lingkup: keranjang, checkout, pembayaran.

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

Model akun, dipakai untuk login/registrasi:

```
User
  name         String, required, trim
  email        String, required, unique, lowercase, trim, format divalidasi regex
  passwordHash String, required, select: false   // tidak pernah ikut ke response
  role         String, enum "customer" | "admin", default "customer"
  createdAt    Date, default now
```

Catatan:
- Password di-hash dengan `bcryptjs` lewat `User.hashPassword(password)` (static) sebelum disimpan; verifikasi login lewat `user.verifyPassword(password)` (method).
- `passwordHash` diberi `select: false`, jadi query biasa tidak pernah mengembalikannya. `login` men-select eksplisit (`.select('+passwordHash')`) untuk memverifikasi, lalu tetap tidak mengirim field ini ke response.
- `user.toPublicJSON()` membentuk representasi aman untuk response API: `{ id, name, email, role, createdAt }` — tanpa `passwordHash`.
- Role `admin` **tidak bisa** didapat lewat jalur publik. `POST /api/auth/register` selalu memberi role `customer` walau body memintanya. Akun `admin` hanya dibuat lewat `seedAdminUser()` di `seed.js`.

## 4. REST API

Semua endpoint di-prefix `/api`. Body & response = **JSON polos** (objek/array
langsung, tanpa wrapper). Error = HTTP status non-2xx + `{ "error": "pesan" }`.

| Method | Path                  | Akses                     | Keterangan | Sukses |
|--------|-----------------------|----------------------------|------------|--------|
| POST   | `/api/auth/register`  | Publik                     | Body `{ name, email, password }`. Role selalu `customer`. Email dinormalkan huruf kecil. | `201` + `{ token, user }` |
| POST   | `/api/auth/login`     | Publik                     | Body `{ email, password }`. Pesan gagal untuk "email tidak ada" dan "password salah" sengaja sama, supaya tidak bisa dipakai menebak email yang terdaftar. | `200` + `{ token, user }` |
| GET    | `/api/auth/me`        | Butuh token (login apa pun) | Header `Authorization: Bearer <token>`. Dipakai frontend memulihkan sesi setelah refresh halaman. | `200` + `{ user }` |
| GET    | `/api/health`         | Publik                     | `{ "status": "ok" }`, tidak menyentuh database. Dipakai Render sebagai Health Check Path. | `200` |
| GET    | `/api/products`       | Publik                     | Daftar produk. Query opsional: `category`, `brand`, `q` (cari nama), `featured` (`true` → hanya produk unggulan), `sort` = `newest`\|`price_asc`\|`price_desc` (default `newest`). Selalu diurutkan **produk unggulan lebih dulu**, lalu `sort`. | `200` |
| GET    | `/api/products/:slug` | Publik                     | Satu produk lengkap dengan colors, dicari berdasarkan `slug`. | `200` (`404` bila tidak ada) |
| POST   | `/api/products`       | Butuh token (role `admin`) | Buat produk. Body = objek produk penuh (termasuk `colors[]`). `slug` dihitung server, abaikan `slug` di body. | `201` + produk |
| PUT    | `/api/products/:slug` | Butuh token (role `admin`) | Ganti/perbarui produk (dicari via `slug`). Body = objek produk penuh; `slug` tidak berubah. | `200` + produk (`404` bila tidak ada) |
| DELETE | `/api/products/:slug` | Butuh token (role `admin`) | Hapus produk (via `slug`). | `204` (tanpa body; `404` bila tidak ada) |
| GET    | `/api/meta`           | Publik                     | `{ "categories": [...], "brands": [...] }` (distinct dari produk) untuk isi filter. | `200` |

Produk: baca (`GET`) tetap publik supaya etalase bisa dibuka pengunjung yang
belum login; tulis (`POST`/`PUT`/`DELETE`) dijaga middleware `requireAuth` +
`requireAdmin` (`backend/middleware/auth.js`) — tanpa token → `401`, token
valid tapi role `customer` → `403`.

Kode status yang dipakai: `200` baca/update, `201` create, `204` delete,
`400` validasi gagal (field wajib kosong, password kurang dari 8 karakter,
format email tidak valid), `401` kredensial salah atau token tidak
ada/tidak valid/kedaluwarsa, `403` sudah login tapi role bukan `admin`,
`404` tidak ditemukan, `409` email sudah terdaftar, `500` galat server.
Beranda memanggil `GET /api/products?featured=true`; halaman kategori memanggil
`GET /api/products?category=...` (produk unggulan otomatis di atas).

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
  package.json         # deps: express, mongoose, cors, dotenv, bcryptjs, jsonwebtoken; engines.node = "20.x"
  .env                 # MONGO_URI, PORT, JWT_SECRET, CORS_ORIGINS, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD
  server.js            # setup express, cors (allowlist dari CORS_ORIGINS), json, GET /api/health, mount routes, connectDB
  db.js                # connectDB()
  models/
    Product.js         # schema Mongoose bersarang
    User.js             # schema akun: name, email, passwordHash, role
  controllers/
    productController.js
    authController.js   # register, login, me
  routes/
    products.js        # router: hubungkan path → controller (tulis dijaga requireAuth + requireAdmin)
    auth.js             # router: register, login, me
  middleware/
    auth.js             # requireAuth, requireAdmin
  utils/
    slug.js            # generateSlug(name)
    token.js            # signToken(user), verifyToken(token)
  data/
    catalog.json       # katalog 10 produk (dari Fase 0), sumber seed.js
  seed.js              # isi DB dengan produk contoh + seedAdminUser()
  tests/               # Jest + Supertest + mongodb-memory-server
    auth.test.js        # tes endpoint /api/auth/* + seedAdminUser
    auth-helper.js       # createUserWithToken/adminAuthHeader/customerAuthHeader dipakai lintas berkas tes
    setup-env.js          # set JWT_SECRET buat lingkungan tes (jest.setupFiles)
  Dockerfile           # image backend (Node)
```

Fungsi:
- `db.js` → `connectDB()` : konek ke `MONGO_URI`, log status.
- `utils/slug.js` → `generateSlug(name)` : `slugify(name)` + `-` + token acak 6 karakter; controller memastikan unik (ulang bila slug sudah ada).
- `utils/token.js`:
  - `signToken(user)` — tandatangani JWT berisi `sub` (id user) dan `role` saja, pakai `JWT_SECRET`, masa berlaku 7 hari.
  - `verifyToken(token)` — verifikasi & decode token; melempar error bila tidak valid/kedaluwarsa.
- `middleware/auth.js`:
  - `requireAuth(req, res, next)` — baca header `Authorization: Bearer <token>`, verifikasi via `verifyToken`, cari user di DB dan tempel ke `req.user`. Token kosong/tidak valid/kedaluwarsa atau user sudah terhapus → `401`.
  - `requireAdmin(req, res, next)` — dipasang setelah `requireAuth`; `req.user.role !== 'admin'` → `403`.
- `controllers/authController.js`:
  - `register(req, res)` — validasi `name`/`email`/`password` wajib dan password minimal 8 karakter (`400`), normalisasi email huruf kecil, tolak duplikat (`409`), hash password lalu buat user role `customer`, balas `201` + `{ token, user }`.
  - `login(req, res)` — cari user by email (`select('+passwordHash')`), verifikasi password; salah atau tidak ada → `401` dengan pesan sama; benar → `200` + `{ token, user }`.
  - `me(req, res)` — kembalikan `req.user` (hasil `requireAuth`) sebagai `{ user }`, dipakai frontend memulihkan sesi.
- `routes/auth.js` — daftarkan `POST /register`, `POST /login`, `GET /me` (dengan `requireAuth`).
- `models/User.js` — schema (lihat §3) + `User.hashPassword(password)` (static), `user.verifyPassword(password)` (method), `user.toPublicJSON()` (method).
- `controllers/productController.js`:
  - `getProducts(req, res)` — baca `req.query` (category/brand/q/featured/sort), bangun filter Mongo, urutkan produk unggulan dulu lalu `sort`, kirim array (`200`).
  - `getProductBySlug(req, res)` — cari by `slug`, `404` bila kosong.
  - `createProduct(req, res)` — validasi body, hitung `slug` via `generateSlug(name)` (abaikan slug dari body), buat dokumen, `201`.
  - `updateProduct(req, res)` — cari by `slug`, validasi, perbarui field kecuali `slug`, `findOneAndUpdate({ new: true })`, `404` bila kosong.
  - `deleteProduct(req, res)` — hapus by `slug`, `204` tanpa body (`404` bila tidak ada).
  - `getMeta(req, res)` — `Product.distinct('category')` & `distinct('brand')`.
- `routes/products.js` — daftarkan 6 route ke fungsi controller di atas; `POST`/`PUT`/`DELETE` dibungkus `requireAuth, requireAdmin`, `GET` tetap publik.
- `server.js` — express, `cors()` dengan allowlist dari `CORS_ORIGINS` (kosong = semua origin diizinkan), `express.json()`, `GET /api/health`, mount `/api/auth`, `/api/products` & `/api/meta`, panggil `connectDB()`, `listen(PORT)`.
- `seed.js` — hapus koleksi produk lalu insert ~10 produk contoh; `seedAdminUser()` meng-upsert satu user role `admin` dari `ADMIN_NAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` (idempoten — jalan dua kali tetap satu akun admin, password diselaraskan ulang ke `ADMIN_PASSWORD` saat ini); jalankan `node seed.js` untuk keduanya.

### Frontend (`/frontend`)

Dibuat dengan Create React App (`react-scripts`); file JSX berekstensi `.js`.

```
frontend/
  package.json             # deps tambahan: react-ga4, logrocket; jest.transformIgnorePatterns override (lihat §11)
  public/
    index.html
    assets/
      logo/ 919-nineteen.png
      products/ ...gambar...
      banner/ ...hero...
  src/
    index.js               # ReactDOM.render(<App/>), panggil initAnalytics()
    App.js                 # <BrowserRouter> + <AuthProvider> + <AnalyticsTracker> + <Routes>
    api/
      client.js            # instance axios (baseURL dari REACT_APP_API_URL), interceptor Authorization + penanganan 401
      products.js          # fungsi per-endpoint
      auth.js               # register(data), login(data), fetchMe()
    context/
      AuthContext.js        # AuthProvider + hook useAuth()
    utils/
      format.js            # formatRupiah()
      authStorage.js         # getToken/setToken/clearToken — satu-satunya berkas yang menyentuh localStorage
    analytics/
      index.js              # initAnalytics, trackPageView, identifyUser, resetIdentity, isAnalyticsEnabled
    components/
      Navbar.js
      Footer.js
      ProductCard.js
      ProductGrid.js       # CSS grid
      CategoryShortcuts.js  # shortcut kategori di Beranda
      ColorPicker.js
      SizePicker.js
      VariantEditor.js     # dipakai di Admin
      ProtectedRoute.js     # guard route: butuh login, opsional requireRole
      AnalyticsTracker.js   # komponen tanpa tampilan, lapor trackPageView tiap ganti route
    pages/
      Beranda.js
      DaftarProduk.js
      DetailProduk.js
      Admin.js
      Login.js              # form login (/masuk)
      Register.js           # form registrasi (/daftar), selalu jadi role customer
      Akun.js               # data akun sendiri + keluar (/akun)
    styles/
      *.css                # flexbox untuk layout umum, grid untuk produk
      auth.css              # halaman Masuk/Daftar/Akun Saya
  Dockerfile               # image frontend (build + serve statis)
```

Fungsi di `src/api/products.js` (thin wrapper Axios, satu fungsi per endpoint):
- `fetchProducts(params)` → `GET /api/products` dengan query params.
- `fetchProduct(slug)` → `GET /api/products/:slug`.
- `createProduct(data)` → `POST /api/products`.
- `updateProduct(slug, data)` → `PUT /api/products/:slug`.
- `deleteProduct(slug)` → `DELETE /api/products/:slug`.
- `fetchMeta()` → `GET /api/meta`.

Fungsi di `src/api/auth.js` (thin wrapper Axios, gaya sama dengan `products.js`):
- `register(data)` → `POST /api/auth/register`.
- `login(data)` → `POST /api/auth/login`.
- `fetchMe()` → `GET /api/auth/me`, mengembalikan `user`.

`src/utils/format.js`:
- `formatRupiah(number)` → string `"Rp750.000"` (pakai `toLocaleString('id-ID')`).

`src/utils/authStorage.js` (kunci `localStorage` = `nineteen_token`):
- `getToken()` / `setToken(token)` / `clearToken()` — baca/tulis/hapus token, dibungkus try/catch karena `localStorage` bisa dilarang di mode privat sebagian browser.

`src/context/AuthContext.js`:
- `AuthProvider` — menyimpan `user` dan `status` (`anonymous`\|`loading`\|`authenticated`); saat mount, kalau ada token tersimpan, panggil `fetchMe()` untuk memulihkan sesi setelah refresh halaman; mendaftarkan handler ke `client.js` yang membersihkan sesi kalau server membalas `401`.
- `useAuth()` — hook: `{ user, status, isAuthenticated, isAdmin, login, register, logout }`.

`src/analytics/index.js` — lihat §10 "Autentikasi & Analytics".

Komponen (props utama):
- `Navbar` — logo "919 Nineteen" + link Beranda / Produk. Belum login: link Masuk + Daftar. Sudah login: nama user (link ke `/akun`) + tombol Keluar. Link Admin hanya tampil untuk role `admin`.
- `Footer` — info toko sederhana.
- `ProductCard({ product })` — gambar warna pertama, nama, brand, `formatRupiah(basePrice)`, link ke `/produk/:slug`.
- `ProductGrid({ products })` — bungkus kartu dalam CSS grid.
- `CategoryShortcuts({ categories })` — daftar shortcut kategori di Beranda, link ke Daftar Produk dengan filter kategori.
- `ColorPicker({ colors, value, onChange })` — pilih warna (ganti galeri).
- `SizePicker({ sizes, value, onChange })` — pilih ukuran, tampilkan stok.
- `VariantEditor({ colors, onChange })` — tambah/hapus warna & ukuran di form admin.
- `ProtectedRoute({ children, requireRole })` — belum login → redirect ke `/masuk` sambil menyimpan tujuan asal di `location.state.from`; login tapi role kurang → tampilkan pesan "Akses ditolak" (bukan redirect, supaya tidak terlihat seperti gagal login); status `loading` (sesi lama sedang diverifikasi) → tampilkan pesan tunggu, belum menendang user.
- `AnalyticsTracker` — dipasang di dalam `BrowserRouter`, memantau `useLocation()` dan memanggil `trackPageView()` tiap perpindahan halaman.

Halaman:
- `Beranda` — panggil `fetchProducts({ featured: true })` (produk unggulan) + `fetchMeta()`; tampilkan hero + `CategoryShortcuts` + grid.
- `DaftarProduk` — panggil `fetchMeta()` + `fetchProducts(params)`; filter kategori/brand + sort harga via state; render `ProductGrid` (produk unggulan sudah di atas dari server).
- `DetailProduk` — baca `:slug` dari route, `fetchProduct(slug)`; state warna & ukuran terpilih; galeri + `ColorPicker` + `SizePicker` + harga/stok.
- `Admin` — `fetchProducts()` untuk tabel; form create/edit pakai `VariantEditor` (termasuk toggle `isFeatured`); `deleteProduct` dengan konfirmasi. Diproteksi lewat `ProtectedRoute requireRole="admin"`.
- `Login` — form email + password; sukses → simpan sesi lalu arahkan ke tujuan asal (`location.state.from`) atau `/`.
- `Register` — form nama + email + password (validasi panjang password ≥ 8 karakter di sisi klien juga); sukses → langsung punya sesi (role `customer`) lalu arahkan ke `/akun`.
- `Akun` — tampilkan nama, email, tipe akun, tanggal bergabung dari `user` di `AuthContext`; tombol keluar; link ke `/admin` bila role `admin`.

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
- backend: `MONGO_URI=mongodb://mongo:27017/nineteen_shop`, `PORT=5000`,
  `JWT_SECRET=dev-secret-919-nineteen` (ganti dengan string acak panjang di
  lingkungan nyata), `CORS_ORIGINS=""` (kosong → semua origin diizinkan, cocok
  untuk development lokal), `ADMIN_NAME=Admin 919`,
  `ADMIN_EMAIL=admin@919nineteen.test`, `ADMIN_PASSWORD=admin12345`.
- frontend: `docker-compose.yml` **tidak** menyetel `REACT_APP_API_URL`,
  `REACT_APP_GA_MEASUREMENT_ID`, maupun `REACT_APP_LOGROCKET_APP_ID` — build
  lewat `docker compose up --build` berjalan dengan analytics nonaktif dan
  base URL API fallback ke `window.location` (lihat §10). Untuk mengisi
  variabel ini butuh build arg tambahan di `frontend/Dockerfile`, di luar
  cakupan setup Docker saat ini.

Distribusi data — **hanya lewat `mongodump`**, bind-mount tidak ikut git:
- `./mongo-data/` — **di-ignore git**. File WiredTiger mentah ternyata
  ~200MB bahkan untuk 10 dokumen seed (MongoDB pre-alokasi file journal),
  jadi tidak pantas masuk repo, dan juga rewel bila dipindah antar-OS/arsitektur.
  Folder ini dibuat otomatis oleh Docker saat `mongo` pertama kali jalan dan
  murni jadi runtime state lokal developer.
- **`mongodump`** `./mongo-dump.archive` (~4.5KB, gzip) — **satu-satunya**
  artefak data yang didistribusikan lewat git. Isinya 10 produk **dan** koleksi
  `users` berisi satu akun admin, jadi penerima bisa langsung masuk ke `/admin`
  setelah restore tanpa menjalankan `seed.js` lebih dulu. Dipulihkan dengan
  `mongorestore` (langkah di README) setelah `docker compose up`, atau jalankan `seed.js`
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

## 10. Autentikasi & Analytics

### Alur token: login sampai ke header request

1. `POST /api/auth/login` atau `POST /api/auth/register` sukses → backend
   membalas `{ token, user }`. `token` adalah JWT ditandatangani `JWT_SECRET`
   (`backend/utils/token.js`), payload cuma `sub` (id user) dan `role`, berlaku
   7 hari.
2. Frontend menyimpan `token` di `localStorage` pada key `nineteen_token`
   (`frontend/src/utils/authStorage.js` — satu-satunya berkas yang menyentuh
   `localStorage` untuk ini).
3. Tiap request Axios berikutnya (`frontend/src/api/client.js`) lewat request
   interceptor yang membaca token dari `authStorage` dan menempelkan header
   `Authorization: Bearer <token>` bila ada.
4. Backend (`backend/middleware/auth.js`, `requireAuth`) memverifikasi token,
   mencari user di DB, dan menempelkannya ke `req.user`. `requireAdmin`
   (dipasang setelah `requireAuth`) menolak `req.user.role !== 'admin'` dengan
   `403`.
5. Refresh halaman: `AuthContext` (`frontend/src/context/AuthContext.js`) saat
   mount memeriksa apakah ada token tersimpan, lalu memanggil `GET /api/auth/me`
   untuk memulihkan `user` — supaya sesi tidak hilang cuma karena halaman
   di-reload.
6. Token ditolak server (kedaluwarsa atau user sudah dihapus) → response
   interceptor di `client.js` menangkap status `401`, menghapus token, dan
   memanggil handler yang didaftarkan `AuthContext` untuk membersihkan sesi di
   frontend. Pengecualian: `401` dari `/api/auth/login` atau
   `/api/auth/register` sendiri (kredensial salah) tidak memicu pembersihan
   ini — itu bukan sesi kedaluwarsa.

### Apa yang melindungi tiap halaman/endpoint

- Frontend: `ProtectedRoute` (`frontend/src/components/ProtectedRoute.js`)
  membungkus route `/akun` (butuh login, role apa pun) dan `/admin` (butuh
  login **dan** `role === 'admin'`). Belum login → redirect ke `/masuk`
  sambil menyimpan tujuan asal. Login tapi role kurang → tampilkan pesan
  "Akses ditolak" di halaman itu sendiri, bukan redirect (supaya tidak
  terlihat seperti login gagal).
- Backend: `GET /api/products`, `GET /api/products/:slug`, dan `GET /api/meta`
  tetap publik. `POST /api/products`, `PUT /api/products/:slug`, dan
  `DELETE /api/products/:slug` dijaga `requireAuth` + `requireAdmin` — lihat
  §4.
- `Navbar` menyembunyikan link "Admin" dari user yang bukan admin (kosmetik
  saja; proteksi sesungguhnya tetap di `ProtectedRoute` dan backend).

### Kenapa token disimpan di `localStorage`

JWT disimpan di `localStorage`, bukan cookie `httpOnly`. Ini pilihan yang
disengaja, dengan konsekuensi yang disadari: skrip apa pun yang berhasil
berjalan di halaman (misalnya lewat celah XSS) bisa membaca token itu dan
menyamar sebagai user tersebut. Cookie `httpOnly` menutup celah ini —
JavaScript halaman tidak bisa membacanya — tapi lebih rumit dipasang karena
frontend (Netlify) dan backend (Render) ada di dua domain terpisah, dan
`localStorage` dipilih untuk menjaga implementasi tetap sederhana.

### Analytics: Google Analytics 4 dan LogRocket

`frontend/src/analytics/index.js` membungkus dua layanan pihak ketiga:
Google Analytics 4 lewat `react-ga4`, dan perekaman sesi (session recording)
lewat `logrocket`.

- **Mati total tanpa variabel lingkungan.** Tanpa
  `REACT_APP_GA_MEASUREMENT_ID` dan `REACT_APP_LOGROCKET_APP_ID`, seluruh
  fungsi di berkas ini (`initAnalytics`, `trackPageView`, `identifyUser`,
  `resetIdentity`) tidak melakukan apa-apa. Efeknya: development lokal dan
  `npm test` tidak pernah mengirim data ke luar.
- `initAnalytics()` dipanggil sekali di `src/index.js` (bukan `App.js`, supaya
  tes yang me-render `<App />` tidak ikut menginisialisasi apa pun).
- `AnalyticsTracker` (dipasang di dalam `BrowserRouter`) memanggil
  `trackPageView(path)` tiap kali `useLocation()` berubah — perlu karena
  aplikasi ini satu halaman (SPA), jadi tanpa ini Google Analytics cuma
  mencatat satu kunjungan per sesi.
- `identifyUser(accountId)` dipanggil `AuthContext` setelah login/registrasi
  berhasil, dan `resetIdentity()` saat logout. **Hanya id akun** yang dikirim
  ke LogRocket — tidak pernah nama atau email.
- LogRocket dikonfigurasi dengan masking eksplisit, bukan mengandalkan
  default: `inputSanitizer: true` (input form disamarkan, termasuk password
  di halaman Masuk/Daftar), plus `requestSanitizer`/`responseSanitizer` yang
  membuang header `Authorization` dan field `token` mana pun dari lalu lintas
  jaringan yang direkam — supaya JWT tidak pernah ikut tersimpan di sesi
  LogRocket.

## 11. Pengujian

- **Backend** (`backend/tests/`) — Jest + Supertest, DB via `mongodb-memory-server`
  (in-memory, tidak perlu MongoDB lokal/Atlas untuk menjalankan tes). Cakupan:
  unit test util (mis. `generateSlug`), integration test controller/route via
  Supertest terhadap DB in-memory, termasuk `auth.test.js` (registrasi, login,
  `/api/auth/me`, `seedAdminUser`) dan `products.test.js` yang kini memakai
  token admin (`tests/auth-helper.js`) untuk tiap request tulis serta menguji
  penolakan `401`/`403` untuk token kosong/tidak valid/role `customer`. Total
  **46 tes di 5 berkas** (sebelumnya 25 di 4 berkas). Jalankan: `cd backend && npm test`.
- **Frontend** (`frontend/src/**/*.test.js`) — Jest + React Testing Library
  (bawaan Create React App). Cakupan: render komponen kunci (`ProductCard`,
  `ColorPicker`, `SizePicker`, dst.), util (`formatRupiah`), serta halaman dan
  komponen autentikasi/analytics baru: `Login.test.js`, `Register.test.js`,
  `ProtectedRoute.test.js` (redirect belum login, tunda saat status
  `loading`, tolak role kurang, loloskan role sesuai), dan
  `analytics/index.test.js` (tanpa variabel lingkungan, tidak ada pustaka
  yang dipanggil). Total **55 tes di 17 berkas** (sebelumnya 38 di 13 berkas).
  Jalankan: `cd frontend && npm test` (`CI=true npm test` untuk sekali jalan).
  Catatan: `react-ga4` versi 3 berupa ES module murni yang secara default
  tidak ditransform oleh Jest bawaan Create React App, sehingga
  `frontend/package.json` butuh override `jest.transformIgnorePatterns` agar
  `react-ga4` ikut ditransform sebelum dijalankan di lingkungan tes.
- **Gate per fase**: lihat `docs/plan.md` bagian "Proses Pengujian" — tes
  dijalankan sebelum dan sesudah tiap fase implementasi.
