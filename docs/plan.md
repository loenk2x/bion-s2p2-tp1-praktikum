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
