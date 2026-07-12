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
- [x] Catat path tiap gambar untuk dipakai nanti di `seed.js` (target akhir `/assets/products/...`) — tersimpan di `assets-staging/catalog.generated.json`.
- [x] Setelah frontend di-scaffold (Fase 1), pindahkan `assets-staging/` → `frontend/public/assets/`.

## Fase 1 — Struktur & tooling
- [x] Buat folder `/frontend` dan `/backend`.
- [x] `backend`: `npm init`, install `express mongoose cors dotenv`, dev `nodemon`.
- [x] `frontend`: scaffold Create React App (`npx create-react-app frontend`), install `react-router-dom axios`.
- [x] Pindahkan `assets-staging/` (Fase 0) → `frontend/public/assets/`.
- [x] `.gitignore` (node_modules, .env) + `README.md` singkat (cara menjalankan). Catatan: **jangan** ignore `mongo-data/` — folder ini sengaja didistribusikan.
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
- [ ] `seed.js` → 10 produk dari `assets-staging/catalog.generated.json` (kategori Road/Trail/Racing; brand diturunkan dari kata pertama nama produk), tiap produk punya warna+ukuran+stok dan path gambar dari Fase 0; `isFeatured` sudah ditandai di data (`feat: true`).
- [ ] Jalankan `node seed.js`, verifikasi via `GET /api/products`.
- [ ] Setelah seed berjalan di Docker, folder `./mongo-data/` kini berisi data awal untuk didistribusikan (seed jadi opsional bagi penerima).
- [ ] Buat arsip cadangan portabel: `docker compose exec -T mongo mongodump --archive --gzip --db nineteen_shop > mongo-dump.archive` (disertakan dalam distribusi; langkah restore ada di README).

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
- [ ] **TODO: dump data.** Setelah semua data final, buat/perbarui arsip cadangan: `docker compose exec -T mongo mongodump --archive --gzip --db nineteen_shop > mongo-dump.archive`.
- [ ] Pastikan `mongo-data/` dan `mongo-dump.archive` ikut dalam paket distribusi (tidak di-ignore).
- [ ] Uji dari nol: di mesin bersih, `docker compose up --build` → data awal muncul tanpa seed; coba juga langkah restore dari `mongo-dump.archive` (lihat README).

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
docker compose exec backend node seed.js   # sekali, untuk isi data contoh
```
