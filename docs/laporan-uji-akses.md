# Laporan Uji Access Control — API 919 Nineteen

Tanggal pengujian: 2026-07-26.

Pengujian dilakukan terhadap backend Express yang jalan di Docker
(`docker compose up -d`), lawan setiap endpoint dengan semua kemungkinan
state autentikasi. Ini laporan hasil uji, bukan laporan perbaikan — semua
temuan dicatat apa adanya.

## Ringkasan angka

- Total check yang dijalankan: **46**.
- Lulus: **46**.
- Gagal: **0**.

Tidak ada kegagalan ditemukan. Semua behaviour access control pada backend
berjalan sesuai spesifikasi di `middleware/auth.js`, `controllers/authController.js`,
dan `controllers/productController.js`.

## Tabel hasil — endpoint x state autentikasi

State autentikasi yang diuji untuk setiap endpoint protected:

1. Tanpa header `Authorization` sama sekali.
2. Header malformed (`Authorization: token-without-bearer-prefix`, tanpa prefix `Bearer`).
3. `Bearer` dengan token garbage (`garbage.token.value`).
4. `Bearer` dengan token yang ditandatangani pakai secret yang salah.
5. `Bearer` dengan token yang sudah expired (`expiresIn: '-1h'`), ditandatangani pakai secret asli.
6. `Bearer` dengan token milik user yang sudah dihapus dari database.
7. `Bearer` dengan token customer yang valid.
8. `Bearer` dengan token admin yang valid.

Untuk `GET /api/auth/me`, endpoint hanya butuh `requireAuth` (bukan
`requireAdmin`), jadi state 7 dan state 8 sama-sama harus sukses (200).
Untuk endpoint product yang admin-only (`POST`, `PUT`, `DELETE`), state 7
(customer) harus kena 403, dan hanya state 8 (admin) yang sukses.

| Endpoint | Method | State autentikasi | Expected | Actual | Pass/Fail |
|---|---|---|---|---|---|
| `/api/health` | GET | tanpa token | 200 | 200 | Pass |
| `/api/products` | GET | tanpa token | 200 | 200 | Pass |
| `/api/products/:slug` | GET | tanpa token | 200 | 200 | Pass |
| `/api/meta` | GET | tanpa token | 200 | 200 | Pass |
| `/api/auth/me` | GET | 1. tanpa header | 401 | 401 | Pass |
| `/api/auth/me` | GET | 2. header malformed | 401 | 401 | Pass |
| `/api/auth/me` | GET | 3. Bearer garbage | 401 | 401 | Pass |
| `/api/auth/me` | GET | 4. Bearer secret salah | 401 | 401 | Pass |
| `/api/auth/me` | GET | 5. Bearer expired | 401 | 401 | Pass |
| `/api/auth/me` | GET | 6. Bearer user terhapus | 401 | 401 | Pass |
| `/api/auth/me` | GET | 7. Bearer customer valid | 200 | 200 | Pass |
| `/api/auth/me` | GET | 8. Bearer admin valid | 200 | 200 | Pass |
| `/api/products` | POST | 1. tanpa header | 401 | 401 | Pass |
| `/api/products` | POST | 2. header malformed | 401 | 401 | Pass |
| `/api/products` | POST | 3. Bearer garbage | 401 | 401 | Pass |
| `/api/products` | POST | 4. Bearer secret salah | 401 | 401 | Pass |
| `/api/products` | POST | 5. Bearer expired | 401 | 401 | Pass |
| `/api/products` | POST | 6. Bearer user terhapus | 401 | 401 | Pass |
| `/api/products` | POST | 7. Bearer customer valid | 403 | 403 | Pass |
| `/api/products` | POST | 8. Bearer admin valid | 201 | 201 | Pass |
| `/api/products/:slug` | PUT | 1. tanpa header | 401 | 401 | Pass |
| `/api/products/:slug` | PUT | 2. header malformed | 401 | 401 | Pass |
| `/api/products/:slug` | PUT | 3. Bearer garbage | 401 | 401 | Pass |
| `/api/products/:slug` | PUT | 4. Bearer secret salah | 401 | 401 | Pass |
| `/api/products/:slug` | PUT | 5. Bearer expired | 401 | 401 | Pass |
| `/api/products/:slug` | PUT | 6. Bearer user terhapus | 401 | 401 | Pass |
| `/api/products/:slug` | PUT | 7. Bearer customer valid | 403 | 403 | Pass |
| `/api/products/:slug` | PUT | 8. Bearer admin valid | 200 | 200 | Pass |
| `/api/products/:slug` | DELETE | 1. tanpa header | 401 | 401 | Pass |
| `/api/products/:slug` | DELETE | 2. header malformed | 401 | 401 | Pass |
| `/api/products/:slug` | DELETE | 3. Bearer garbage | 401 | 401 | Pass |
| `/api/products/:slug` | DELETE | 4. Bearer secret salah | 401 | 401 | Pass |
| `/api/products/:slug` | DELETE | 5. Bearer expired | 401 | 401 | Pass |
| `/api/products/:slug` | DELETE | 6. Bearer user terhapus | 401 | 401 | Pass |
| `/api/products/:slug` | DELETE | 7. Bearer customer valid | 403 | 403 | Pass |
| `/api/products/:slug` | DELETE | 8. Bearer admin valid | 204 | 204 | Pass |

Total baris di tabel ini: 36 check (4 public + 32 kombinasi endpoint protected x state).

Detail pesan error yang dikembalikan `middleware/auth.js` (file
`backend/middleware/auth.js`):
- State 1 dan 2 (tidak ada token Bearer yang bisa dibaca): `{"error":"Token tidak ditemukan"}`.
- State 3–6 (token ada tapi gagal verifikasi atau user tidak ditemukan): `{"error":"Token tidak valid"}`.
- State 7 kena `requireAdmin` (file yang sama): `{"error":"Akses khusus admin"}`.

Catatan soal state 2 (header malformed): karena header tidak diawali
`Bearer `, `readBearerToken()` di `backend/middleware/auth.js` menganggap
tidak ada token sama sekali. Jadi pesannya sama dengan state 1
("Token tidak ditemukan"), bukan pesan "token tidak valid" yang terpisah.
Ini bukan bug — cuma catatan supaya perilakunya tidak membingungkan saat
dibaca ulang.

## Tabel hasil — behaviour check tambahan

| No | Behaviour yang diuji | Expected | Actual | Pass/Fail |
|---|---|---|---|---|
| 1 | Register dengan email yang sudah terdaftar | 409 | 409, `{"error":"Email sudah terdaftar"}` | Pass |
| 2 | Register dengan password di bawah 8 karakter | 400 | 400, `{"error":"Password minimal 8 karakter"}` | Pass |
| 3 | Register dengan email format salah (`not-an-email`) | 400 | 400, `{"error":"User validation failed: email: Format email tidak valid"}` | Pass |
| 4 | Register sambil kirim `"role":"admin"` di body | Akun tetap jadi `customer` | `user.role` = `"customer"` walau body kirim `"role":"admin"` | Pass |
| 5 | Login dengan password salah (email terdaftar) | 401 | 401, `{"error":"Email atau password salah"}` | Pass |
| 6 | Login dengan email yang tidak terdaftar | 401 | 401, `{"error":"Email atau password salah"}` | Pass |
| 7 | Pesan error check 5 dan check 6 identik | Sama persis | Sama persis: `"Email atau password salah"` | Pass |
| 8 | Login dengan email diketik pakai huruf kapital | 200, login sukses | 200, sukses, `user.email` ternormalisasi lowercase | Pass |
| 9 | Tidak ada string `passwordHash` di response manapun | Tidak ada | Dicek pada 2x `POST /api/auth/register`, 2x `POST /api/auth/login`, 2x `GET /api/auth/me` — semua bersih | Pass |
| 10 | `GET /api/auth/me` dengan token customer mengembalikan identitas customer itu sendiri, bukan orang lain | `user.id`/`email` cocok dengan akun pemilik token | Cocok — token milik `qa.customer.919test@example.com` mengembalikan data akun yang sama | Pass |

Total baris di tabel ini: 10 check.

## Rincian teknis setup pengujian

- Token dengan secret salah dan token expired dibuat lewat
  `docker compose exec -T backend node -e "..."` di dalam container backend,
  pakai package `jsonwebtoken` yang sudah ada di `node_modules` backend.
  Secret asli dibaca dari `docker-compose.yml` (`JWT_SECRET: dev-secret-919-nineteen`
  pada service `backend`), dikonfirmasi sama dengan `process.env.JWT_SECRET`
  di dalam container.
- Untuk state "token milik user yang sudah dihapus": register akun sementara
  (`qa.ghost.919test@example.com`), ambil token-nya, hapus user itu dari
  MongoDB lewat `User.deleteOne` (model di `backend/models/User.js`), lalu
  pakai token yang sama (masih valid secara signature) untuk memanggil
  endpoint. `requireAuth` di `backend/middleware/auth.js` mencari user
  lewat `User.findById(payload.sub)` — karena user sudah tidak ada,
  hasilnya 401.
- Akun customer uji (`qa.customer.919test@example.com`) dipakai untuk semua
  state 7 (customer valid) dan untuk check pesan error login serta
  check login case-insensitive.
- Produk uji (`qa-test-product-iaskn1`) dibuat lewat `POST /api/products`
  sebagai bagian dari uji state 8, lalu dipakai ulang untuk uji `PUT` dan
  `DELETE` state 8, dan dihapus di langkah `DELETE` state 8 yang terakhir.
  Produk ini tidak pernah menyentuh 10 produk asli di katalog.

## Cleanup — status akhir

- Jumlah produk di `GET /api/products` di akhir pengujian: **10** (sama
  seperti sebelum pengujian dimulai). Produk uji `qa-test-product-iaskn1`
  sudah dihapus lewat `DELETE /api/products/:slug` state 8 di atas.
- Akun yang dibuat selama pengujian (semua dihapus lewat
  `User.deleteMany` di `backend/models/User.js`, dijalankan lewat
  `docker compose exec -T backend node -e "..."`):
  - `qa.customer.919test@example.com`
  - `qa.ghost.919test@example.com` (dihapus lebih awal, sebagai bagian dari uji state 6)
  - `qa.escalate.919test@example.com`
  - `qa.leakcheck.919test@example.com`
- Setelah cleanup, isi collection `User` cuma tersisa:
  - `admin@919nineteen.test` (akun admin, seperti yang diminta).
  - `user1@919nineteen.test` — akun ini **sudah ada sebelum pengujian ini
    dimulai** (bukan dibuat oleh pengujian ini), jadi dibiarkan apa adanya
    dan tidak dihapus.
- `seed.js` / `seedDatabase()` tidak pernah dijalankan.
- `mongo-dump.archive` tidak diubah.
- Tidak ada source file yang diubah.
- Container Docker (`mongo`, `backend`, `frontend`) dibiarkan tetap jalan.

## Kesimpulan

Semua 46 check lulus. Tidak ada endpoint yang bocor akses ke state
autentikasi yang seharusnya ditolak, tidak ada privilege escalation lewat
`role` di body register, error message login tidak membocorkan email mana
yang terdaftar, dan `passwordHash` tidak pernah muncul di response manapun.
