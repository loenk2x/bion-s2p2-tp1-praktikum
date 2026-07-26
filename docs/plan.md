# Implementation Plan — 919 Nineteen

Urutan eksekusi. Setiap fase menghasilkan sesuatu yang bisa dijalankan/diuji.
Rujukan detail: `docs/technical-design.md`.

## Prasyarat
- Node.js terpasang.
- MongoDB berjalan lokal (`mongodb://localhost:27017/nineteen_shop`) atau URI Atlas.

## Proses Pengujian
- `backend`: Jest + Supertest + `mongodb-memory-server` (DB in-memory, tidak
  butuh MongoDB lokal untuk tes). Jalankan: `cd backend && npm test`.
- `frontend`: Jest + React Testing Library (bawaan Create React App).
  Jalankan: `cd frontend && npm test` (tambahkan `CI=true` untuk mode
  non-interaktif/sekali jalan).
- **Gate tiap fase:** jalankan `npm test` di `backend` dan `frontend`
  **sebelum** mulai mengerjakan fase (baseline harus hijau) dan **setelah**
  fase selesai (regresi harus tetap hijau + tes baru untuk fitur fase
  tersebut lulus). Tes baru ditambahkan seiring kode pada fase terkait
  (mis. `slug.js` dan `productController.js` dapat unit/integration test di
  Fase 2; komponen React dapat test di Fase 5-7).

## Fase 0 — Aset gambar (dari 910.id) [disupervisi]
- [x] Telusuri 910.id, susun daftar ~10 produk pilihan + gambar produk & banner; **tunjukkan daftar ke user untuk disupervisi** sebelum mengunduh.
- [x] Unduh gambar terpilih ke folder staging `assets-staging/{logo,products}/` (frontend belum di-scaffold). **Banner dilewati** atas keputusan user (bisa ditambahkan belakangan bila diperlukan).
- [x] Buat/ubah logo menjadi "919 Nineteen".
- [x] Catat path tiap gambar untuk dipakai nanti di `seed.js` (target akhir `/assets/products/...`) — tersimpan di `backend/data/catalog.json`.
- [x] Setelah frontend di-scaffold (Fase 1), pindahkan `assets-staging/` → `frontend/public/assets/`.

## Fase 1 — Struktur & tooling
- [x] Buat folder `/frontend` dan `/backend`.
- [x] `backend`: `npm init`, install `express mongoose cors dotenv`, dev `nodemon`.
- [x] `frontend`: scaffold Create React App (`npx create-react-app frontend`), install `react-router-dom axios`.
- [x] Pindahkan `assets-staging/` (Fase 0) → `frontend/public/assets/`.
- [x] `.gitignore` (node_modules, .env, **mongo-data/**) + `README.md` singkat (cara menjalankan). Keputusan direvisi di Fase 3: `mongo-data/` **di-ignore** (WiredTiger mentah ~200MB untuk 10 dokumen), distribusi data lewat `mongo-dump.archive` saja.
- [x] `backend/Dockerfile`, `frontend/Dockerfile`, dan `docker-compose.yml` (mongo + backend + frontend). Mongo pakai bind-mount `./mongo-data:/data/db`.

## Fase 2 — Backend API
- [x] `db.js` → `connectDB()`.
- [x] `utils/slug.js` → `generateSlug(name)` (slugify + token acak; unik & immutable).
- [x] `models/Product.js` → schema bersarang (colors → sizes) + `slug` (unique) + `isFeatured`.
- [x] `controllers/productController.js` → 6 fungsi (getProducts, getProductBySlug, createProduct, updateProduct, deleteProduct, getMeta) + validasi; slug dihitung saat create, tidak diubah saat update.
- [x] `routes/products.js` → 6 route (`:slug` untuk detail/update/delete).
- [x] `server.js` → express + cors + json + mount route + connectDB + listen.
- [x] Jest/Supertest integration test tiap endpoint (`backend/tests/products.test.js`) + uji manual via `docker compose` + curl: CRUD + filter + featured + meta + 404.

## Fase 3 — Seed data
- [x] `seed.js` → 10 produk dari `backend/data/catalog.json` (kategori Road/Trail/Racing; brand diturunkan dari kata pertama nama produk), tiap produk punya warna+ukuran+stok dan path gambar dari Fase 0; `isFeatured` sudah ditandai di data (`feat: true`). Ukuran (39-44) + stok acak + SKU dibuat oleh `seed.js` sendiri (tidak ada di `catalog.json`). Catatan: path `catalog.json` awalnya salah arah ke `assets-staging/` di luar build context Docker backend — dipindah ke `backend/data/catalog.json` setelah ketahuan gagal saat `docker compose exec backend node seed.js`.
- [x] Jalankan `node seed.js`, verifikasi via `GET /api/products` — 10 produk, 4 unggulan tampil duluan, `GET /api/meta` mengembalikan 3 kategori & 7 brand.
- [x] **Direvisi:** `mongo-data/` (~200MB WiredTiger mentah untuk 10 dokumen) diputuskan **tidak** ikut didistribusikan lewat git — di-ignore. `.gitignore`, README, dan `technical-design.md` §9 diperbarui: satu-satunya artefak data yang didistribusikan adalah `mongo-dump.archive`; penerima wajib `mongorestore` atau `node seed.js` setelah `docker compose up`.
- [x] Buat arsip cadangan portabel: `docker compose exec -T mongo mongodump --archive --gzip --db nineteen_shop > mongo-dump.archive` (8KB, 10 dokumen) — **ini yang disertakan dalam distribusi**; langkah restore ada di README.

## Fase 4 — Frontend fondasi
- [ ] `api/client.js` (axios baseURL) + `api/products.js` (6 fungsi wrapper).
- [ ] `utils/format.js` → `formatRupiah()`.
- [ ] `App.js` → BrowserRouter + Routes (Beranda `/`, Daftar Produk `/produk`, Detail `/produk/:slug`, Admin `/admin`).
- [ ] `Navbar` (logo 919 Nineteen + nav) & `Footer`.
- [ ] Styling dasar (flexbox layout) + reset CSS.

## Fase 5 — Halaman katalog
- [ ] `ProductCard` + `ProductGrid` (CSS grid) + `CategoryShortcuts`.
- [ ] `Beranda` — hero banner + shortcut kategori + grid produk unggulan (`featured=true`).
- [ ] `DaftarProduk` — filter kategori/brand (dari `fetchMeta`) + sort harga + grid (unggulan di atas).

## Fase 6 — Detail produk
- [ ] `ColorPicker` + `SizePicker`.
- [ ] `DetailProduk` — galeri per-warna, pilih warna→ukuran, tampil harga/stok, deskripsi.

## Fase 7 — Admin
- [ ] Tabel produk (list + tombol edit/hapus).
- [ ] `VariantEditor` (tambah/hapus warna & ukuran) + toggle `isFeatured`.
- [ ] Form create/edit produk → `createProduct`/`updateProduct`.
- [ ] Hapus dengan konfirmasi → `deleteProduct`.

## Fase 8 — Rapikan
- [ ] Poles gaya agar mirip 910.id (spacing, tipografi, warna aksen).
- [ ] Responsif (grid auto-fill, navbar).
- [ ] Empty/loading/error state sederhana.
- [ ] Lengkapi `README.md`: langkah menjalankan backend, seed, frontend.

## Fase 9 — Finalisasi distribusi (akhir proyek)
- [x] Dump data final: `docker compose exec -T mongo mongodump --archive --gzip --db nineteen_shop > mongo-dump.archive` (10 dokumen, 4KB).
- [x] Pastikan `mongo-dump.archive` ikut dalam paket distribusi (tidak di-ignore). `mongo-data/` **tetap di-ignore** (lihat Fase 3 — keputusan direvisi dari rencana awal).
- [x] Uji dari nol: `docker compose down` + hapus `mongo-data/` lokal + `docker compose up --build` (mongo + backend + **frontend**, image produksi via `serve` — belum pernah diuji sebelumnya) → database kosong terverifikasi (`GET /api/products` → `[]`) → `mongorestore` dari `mongo-dump.archive` → 10 produk kembali, terverifikasi lewat API dan screenshot tiap halaman terhadap stack Docker penuh ini.

---

# Lanjutan: Autentikasi, Analytics, dan Deploy

Empat fase tambahan di bawah ini menambah login/registrasi, pemantauan
pemakaian, dan penerbitan aplikasi ke internet. Urutannya disengaja:
autentikasi lebih dulu karena mengubah kontrak API (endpoint tulis jadi
butuh token) dan karenanya mengubah tes yang sudah ada; analytics menyusul
karena bersifat menambah saja; konfigurasi produksi dikerjakan terpisah dari
deploy supaya semua perubahan kode selesai dan teruji lokal sebelum ada yang
dipublikasikan.

**Aturan penting:** tidak ada yang di-deploy sebelum Fase 10 selesai. Saat ini
`POST`, `PUT`, dan `DELETE /api/products` terbuka tanpa autentikasi — men-deploy
lebih dulu berarti menerbitkan API admin yang bisa dipakai siapa saja untuk
menghapus seluruh katalog.

Ruang lingkup di `docs/technical-design.md` §1 masih menyebut "Non-lingkup:
akun user, autentikasi" dan "Admin — Tanpa login". Bagian §1, §3 (model data),
§4 (REST API), §5 (struktur folder), dan §9 (variabel lingkungan) diperbarui
sebagai bagian dari Fase 10-12.

## Fase 10 — Autentikasi (login, registrasi, JWT)

Keputusan yang sudah diambil:
- Halaman terproteksi: `/admin` khusus role `admin`; ditambah satu halaman
  `/akun` yang cukup butuh login apa pun (customer atau admin).
- Registrasi publik **selalu** membuat role `customer`. Akun `admin` hanya
  dibuat lewat `seed.js` — tidak ada jalur di API publik untuk menaikkan role
  diri sendiri.
- JWT disimpan di `localStorage` (permintaan eksplisit). Konsekuensinya: skrip
  apa pun yang berhasil jalan di halaman bisa membaca token dan menyamar jadi
  user itu. Alternatif `httpOnly` cookie menutup celah itu tapi lebih rumit
  untuk dua domain terpisah (Netlify + Render).

### Backend — model, token, middleware

- [x] `npm install bcryptjs jsonwebtoken` di `backend`. Dipilih `bcryptjs`
      (JavaScript murni) alih-alih `bcrypt` (native) supaya tidak butuh
      compiler C++ saat build di Render maupun di image Alpine.
- [x] `models/User.js` — `name` (required), `email` (required, unique,
      lowercase, trim), `passwordHash` (required, `select: false`), `role`
      (enum `customer`|`admin`, default `customer`), `createdAt`.
      `passwordHash` tidak boleh pernah ikut di response.
- [x] `utils/token.js` — `signToken(user)` dan `verifyToken(token)`, pakai
      `process.env.JWT_SECRET`, masa berlaku 7 hari. Payload berisi `sub`
      (id user) dan `role` saja.
- [x] `middleware/auth.js` — `requireAuth` (baca header `Authorization:
      Bearer <token>`, verifikasi, tempel `req.user`; gagal → `401`) dan
      `requireAdmin` (dipasang setelah `requireAuth`; role bukan `admin` →
      `403`).
- [x] `controllers/authController.js` — `register`, `login`, `me`.
- [x] `routes/auth.js` + mount `/api/auth` di `server.js`.

### Backend — proteksi endpoint produk

- [x] `routes/products.js`: `POST /`, `PUT /:slug`, `DELETE /:slug` dibungkus
      `requireAuth, requireAdmin`. `GET /` dan `GET /:slug` **tetap publik** —
      etalase harus bisa dibuka pengunjung yang belum login.
- [x] `GET /api/meta` tetap publik (dipakai filter di Daftar Produk).

### Endpoint baru

| Method | Path | Keterangan | Sukses |
|--------|------|------------|--------|
| POST | `/api/auth/register` | Body `{ name, email, password }`. Role selalu `customer`. | `201` + `{ token, user }` |
| POST | `/api/auth/login` | Body `{ email, password }`. | `200` + `{ token, user }` |
| GET | `/api/auth/me` | Butuh Bearer token. Dipakai frontend untuk memulihkan sesi setelah refresh. | `200` + `{ user }` |

Kode status: `400` validasi gagal (email tidak valid, password < 8 karakter),
`401` kredensial salah atau token tidak valid/kedaluwarsa, `403` role tidak
cukup, `409` email sudah terpakai. Pesan login yang gagal tidak membedakan
"email tidak ada" dan "password salah" — keduanya `401` dengan pesan sama.

### Akun admin di data awal

- [x] `seed.js` membuat satu user `admin` dari `ADMIN_EMAIL` dan
      `ADMIN_PASSWORD` (ada nilai default untuk demo kelas, dicatat di README).
      Tanpa ini, setelah deploy tidak ada satu pun akun yang bisa membuka
      `/admin`.
- [x] Regenerasi `mongo-dump.archive` supaya koleksi `users` ikut. Siapa pun
      yang `mongorestore` dari arsip lama akan dapat katalog tanpa admin.
      Dikerjakan tanpa menjalankan ulang `seedDatabase()`, jadi 10 produk yang
      sudah didistribusikan tetap sama persis (stok/SKU tidak diacak ulang) —
      hanya akun admin yang ditambahkan. Arsip baru: 4501 byte, 10 produk +
      1 user. Diverifikasi dengan `mongorestore` ke database sementara
      (`verify_restore`) lalu dihitung ulang, supaya database lokal tidak
      tersentuh.

### Frontend

- [x] `src/utils/authStorage.js` — `getToken()`, `setToken()`, `clearToken()`;
      satu-satunya tempat yang menyentuh `localStorage`.
- [x] `src/api/auth.js` — `register(data)`, `login(data)`, `fetchMe()`.
- [x] `src/api/client.js` — request interceptor menempelkan header
      `Authorization`; response interceptor menangkap `401`, menghapus token,
      lalu mengarahkan ke `/login`. Interceptor kedua ini wajib: token
      kedaluwarsa tanpa penanganan muncul sebagai kegagalan senyap yang mirip
      bug.
- [x] `src/context/AuthContext.js` — `AuthProvider` + hook `useAuth`. Saat
      mount, kalau ada token di `localStorage`, panggil `fetchMe()` untuk
      memulihkan sesi; kalau token ditolak, bersihkan.
- [x] `src/components/ProtectedRoute.js` — props `requireRole` opsional.
      Belum login → redirect `/login` sambil menyimpan tujuan asal supaya
      user dikembalikan ke sana setelah berhasil masuk. Login tapi role kurang
      → tampilkan pesan "akses ditolak", bukan redirect (supaya tidak terlihat
      seperti gagal login).
- [x] `src/pages/Login.js`, `src/pages/Register.js`, `src/pages/Akun.js`
      (nama, email, role, tanggal bergabung). Teks UI Bahasa Indonesia,
      konsisten dengan halaman lain.
- [x] `src/styles/auth.css`.
- [x] `App.js` — bungkus dengan `AuthProvider`; route `/login`, `/daftar`,
      `/akun` (butuh login), `/admin` (butuh role `admin`).
- [x] `Navbar.js` — belum login: "Masuk" + "Daftar". Sudah login: nama user +
      "Keluar". Link "Admin" hanya muncul untuk role `admin`.

### Tes Fase 10

- [x] `backend/tests/auth.test.js` — registrasi sukses, email duplikat `409`,
      password terlalu pendek `400`, login benar/salah, `/api/auth/me` dengan
      dan tanpa token, `passwordHash` tidak pernah muncul di response.
- [x] **Perbaiki `backend/tests/products.test.js`.** Tes create/update/delete
      yang ada sekarang memanggil endpoint tanpa kredensial dan akan berubah
      jadi `401` begitu middleware terpasang. Tambahkan helper yang membuat
      admin lalu menempelkan token ke tiap request tulis. Ini konsekuensi yang
      diharapkan, bukan regresi.
- [x] Tes baru: tulis tanpa token → `401`; tulis dengan token customer →
      `403`; baca tanpa token → tetap `200`.
- [x] Frontend: render `Login`, `Register`, `ProtectedRoute` (redirect saat
      belum login), dan Navbar dalam dua kondisi (login / belum).

## Fase 11 — Analytics (Google Analytics + LogRocket)

Keputusan yang sudah diambil: LogRocket hanya menerima **id akun**, bukan nama
atau email. Sesi tetap bisa dibedakan satu sama lain dan bisa ditelusuri
sendiri lewat database, tapi LogRocket tidak pernah menyimpan data pribadi.

- [x] `npm install react-ga4 logrocket` di `frontend`.
- [x] `src/analytics/index.js` — `initAnalytics()`, `trackPageView(path)`,
      `identifyUser(accountId)`. Semua fungsi **tidak melakukan apa-apa** bila
      variabel lingkungannya kosong, sehingga development lokal dan `npm test`
      tidak pernah mengirim apa pun ke luar.
- [x] `src/components/AnalyticsTracker.js` — komponen kosong di dalam
      `BrowserRouter` yang memantau perubahan `useLocation()` dan memanggil
      `trackPageView()`. Aplikasi satu halaman hanya memuat satu halaman nyata,
      jadi tanpa ini Google Analytics cuma mencatat satu kunjungan per sesi.
- [x] `src/index.js` — panggil `initAnalytics()` sekali saat start. Diletakkan
      di `index.js`, bukan `App.js`, supaya tes yang me-render `<App />` tidak
      ikut menginisialisasi apa pun.
- [x] Masking LogRocket diatur **eksplisit** (`inputSanitizer`), bukan
      mengandalkan default. Halaman Login dan Register berisi password, dan
      LogRocket merekam ketikan.
- [x] JWT tidak boleh masuk ke data sesi LogRocket. Ditangani lewat
      `requestSanitizer`/`responseSanitizer` di konfigurasi `LogRocket.init`
      yang membuang header `Authorization` dan field `token` mana pun.
- [x] `AuthContext` memanggil `identifyUser(user.id)` setelah login berhasil
      dan mereset saat logout.
- [x] Variabel lingkungan baru (build time, lihat Fase 12):
      `REACT_APP_GA_MEASUREMENT_ID`, `REACT_APP_LOGROCKET_APP_ID`.
- [x] Tes: `initAnalytics()` tanpa variabel lingkungan tidak memanggil pustaka
      mana pun; seluruh tes frontend yang ada tetap hijau.
- **Catatan yang ditemukan saat implementasi:** `react-ga4` versi 3 (dependensi
  yang ter-install, lihat `frontend/package.json`) berupa ES module murni.
  Jest bawaan Create React App secara default tidak mentransformnya (pola
  bawaan mengecualikan seluruh `node_modules`), sehingga `import ReactGA from
  'react-ga4'` gagal di tes tanpa penanganan tambahan. Perbaikannya:
  `frontend/package.json` menambahkan override
  `jest.transformIgnorePatterns` yang mengecualikan `react-ga4` dari daftar
  yang tidak ditransform.

## Fase 12 — Konfigurasi produksi (belum deploy)

Semua perubahan kode yang dibutuhkan produksi, dikerjakan dan diuji lokal
dulu. Tidak ada yang dipublikasikan di fase ini.

- [x] **`frontend/src/api/client.js` — wajib diubah.** Sekarang base URL
      diturunkan dari `window.location.hostname` + port `5000`. Di Netlify itu
      menunjuk ke domain Netlify port 5000 yang tidak ada isinya; backend ada
      di host Render yang sama sekali berbeda. Ubah jadi: pakai
      `REACT_APP_API_URL` bila ada; penurunan dari `window.location` hanya
      dipertahankan sebagai fallback development.
- [x] **CORS dipersempit.** `server.js` sekarang memakai `cors()` tanpa
      argumen — mengizinkan semua origin. Ganti jadi allowlist dari
      `CORS_ORIGINS` (dipisah koma): domain Netlify + `http://localhost:3000`.
- [x] `GET /api/health` → `200 { status: 'ok' }`, untuk memastikan service
      hidup tanpa harus menyentuh database. Dipakai juga sebagai Health Check
      Path di Render (Fase 13).
- [x] `backend/package.json` — tambah `"engines": { "node": "20.x" }`. Tanpa
      pin ini Render memilih versi Node bawaannya yang belum tentu cocok
      dengan dependensi.
- [x] **`netlify.toml` di root** — `base = "frontend"`, `command = "npm run
      build"`, `publish = "build"`, plus redirect `/*` → `/index.html`
      status `200`. **Koreksi dari rencana awal:** `publish` sempat ditulis
      `"frontend/build"` di sini, tapi itu salah — Netlify me-resolve `publish`
      relatif terhadap `base`, jadi begitu `base` sudah `"frontend"`, cukup
      `"build"` (bukan `"frontend/build"`, yang berarti `frontend/frontend/build`
      dan tidak ada). Redirect ini wajib: tanpa itu membuka
      `/produk/haze-aegis-a1b2c3` langsung atau me-refresh di halaman itu
      menghasilkan 404, karena Netlify mencari berkas di path tersebut dan
      tidak menemukannya. Menu dari Beranda tetap jalan — itu sebabnya masalah
      ini baru ketahuan saat orang lain menempelkan link langsung.
- [x] `backend/.env.example` + `docker-compose.yml` — tambah `JWT_SECRET`,
      `CORS_ORIGINS`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. `.env`
      tetap di-ignore git; secret asli tidak pernah masuk repo.
- [x] `frontend/.env.example` — `REACT_APP_API_URL`,
      `REACT_APP_GA_MEASUREMENT_ID`, `REACT_APP_LOGROCKET_APP_ID`.
- [x] Perbarui `README.md` dan `docs/technical-design.md` (§1, §3, §4, §5, §9,
      dan bagian baru §10 "Autentikasi & Analytics" + §11 Pengujian
      renumbered).
- [x] Uji lokal penuh terhadap stack Docker (mongo + backend + frontend).
      Hasil yang terverifikasi:
      `GET /api/health` → `{"status":"ok"}`;
      tulis produk tanpa token → `401`;
      login admin → role `admin`;
      registrasi akun baru → role `customer` dan `passwordHash` tidak ikut di
      response;
      tulis produk dengan token customer → `403`;
      `GET /api/auth/me` dengan token admin → data user benar;
      CRUD penuh sebagai admin (create → update harga, `slug` tidak berubah →
      delete `204`), katalog kembali ke 10 produk;
      frontend container melayani `/` dan deep link `/produk/<slug>` dengan
      `200` (fallback `serve -s` ke `index.html`, setara aturan redirect
      Netlify).

## Fase 13 — Deploy (Render + Netlify) [setelah user mengonfirmasi hasil akhir]

Prasyarat: Fase 10-12 selesai, seluruh tes hijau, dan user sudah menyetujui
hasil akhir versi lokal.

Akun & biaya: Render punya paket gratis untuk web service. Konsekuensinya
service **dimatikan setelah 15 menit tanpa permintaan**, dan permintaan
pertama sesudah itu butuh sekitar satu menit untuk dijawab karena service
harus dinyalakan ulang. Bangunkan dulu sebelum demo langsung, atau naikkan ke
paket berbayar (mulai ~$7/bulan) kalau jeda itu tidak bisa diterima. MongoDB
Atlas, Netlify, Google Analytics, dan LogRocket cukup dengan paket gratis.

### Database — MongoDB Atlas

- [ ] Buat cluster gratis (M0), user database, dan izin akses jaringan.
- [ ] Pulihkan data: `mongorestore --uri "<atlas-uri>" --archive --gzip --drop
      < mongo-dump.archive`. Berkas di Render bersifat sementara dan hilang
      tiap deploy atau restart, jadi MongoDB tidak bisa hidup di sana.

### Backend — Render

- [ ] Buat Web Service baru dari repositori ini, isi **Root Directory** =
      `backend`. Render mendukung repositori berisi lebih dari satu aplikasi
      secara bawaan, jadi tidak perlu `git subtree push` atau merestrukturisasi
      repo — cukup arahkan ke subfoldernya.
- [ ] Build Command `npm install`, Start Command `npm start` (sudah ada di
      `backend/package.json`).
- [ ] Health Check Path `/api/health` — dipakai Render untuk memastikan
      service benar-benar siap sebelum lalu lintas dialihkan ke versi baru.
- [ ] Environment variables: `MONGO_URI` (Atlas), `JWT_SECRET`, `CORS_ORIGINS`
      (domain Netlify), `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. `PORT`
      diisi Render sendiri — `server.js` sudah membaca `process.env.PORT`, jadi
      tidak perlu diubah. Langkah lengkap ada di `docs/deployment.md`.
- [ ] Versi Node diambil dari `"engines"` di `backend/package.json` (Fase 12).
- [ ] Auto-deploy aktif: setiap push ke `main` memicu deploy ulang.
- [ ] Verifikasi `GET /api/health` dan `GET /api/products`.

### Frontend — Netlify

- [ ] Hubungkan repositori; konfigurasi build sudah ada di `netlify.toml`.
- [ ] Environment variables: `REACT_APP_API_URL` (URL Render + `/api`),
      `REACT_APP_GA_MEASUREMENT_ID`, `REACT_APP_LOGROCKET_APP_ID`. Create React
      App menanamkan variabel ini ke dalam bundle **saat build**, tidak dibaca
      saat runtime — mengubah URL API berarti harus build ulang.
- [ ] Setelah domain Netlify final, perbarui `CORS_ORIGINS` di Render.

### Verifikasi akhir

- [ ] Beranda, Daftar Produk, Detail Produk terbuka tanpa login.
- [ ] Buka link produk **langsung** (bukan lewat menu) dan refresh di halaman
      itu — memastikan redirect Netlify bekerja.
- [ ] Registrasi akun baru → dapat role `customer` → `/akun` terbuka →
      `/admin` ditolak.
- [ ] Login sebagai admin → `/admin` terbuka → tambah/ubah/hapus produk.
- [ ] Logout → endpoint tulis ditolak.
- [ ] Kunjungan tercatat di Google Analytics dan sesi terekam di LogRocket.

## Perintah menjalankan (target akhir)

Manual:
```
# backend
cd backend && npm install && node seed.js && npm run dev

# frontend
cd frontend && npm install && npm start
```

Docker:
```
docker compose up --build
# isi data (pilih salah satu):
docker compose exec -T mongo mongorestore --archive --gzip --drop < mongo-dump.archive
# atau
docker compose exec backend node seed.js
```
