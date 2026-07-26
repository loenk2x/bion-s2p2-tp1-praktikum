# Panduan Deployment

Dokumen ini menjelaskan cara deploy aplikasi 919 Nineteen ke lingkungan
production: database di MongoDB Atlas, backend di Render, frontend di
Netlify, ditambah Google Analytics 4 dan LogRocket. Urutannya bukan bebas —
setiap tahap butuh output dari tahap sebelumnya:

1. Database harus ada lebih dulu, karena backend tidak bisa start tanpa
   `MONGO_URI` yang valid.
2. Backend harus di-deploy sebelum frontend, karena frontend butuh tahu URL
   publik backend.
3. Frontend baru bisa di-build setelah URL backend diketahui, karena Create
   React App (CRA) menanam (bake) `REACT_APP_API_URL` ke dalam bundle
   JavaScript pada saat `npm run build` — bukan dibaca saat aplikasi
   berjalan (runtime). Nilai yang salah atau kosong pada saat build tidak
   bisa diperbaiki tanpa build ulang.

Akun & biaya: MongoDB Atlas, Netlify, Google Analytics, dan LogRocket cukup
dengan paket gratis. Render juga punya paket gratis untuk Web Service, tapi
paket ini mematikan service setelah 15 menit tanpa permintaan — detail ada di
bagian Render di bawah.

## 1. MongoDB Atlas

### Membuat cluster M0 (gratis)

Buat akun/organisasi di MongoDB Atlas, lalu buat cluster baru dengan tier
**M0** (free tier). Pilih region terdekat dengan region Render yang akan
dipakai di langkah berikutnya untuk mengurangi latensi.

### Membuat database user

Di menu **Database Access**, buat user baru dengan password (autentikasi
username/password, bukan sertifikat). Password ini yang nanti masuk ke
`MONGO_URI`, jadi simpan di tempat aman — password ini muncul apa adanya di
connection string.

### Konfigurasi network access

Di menu **Network Access**, tambahkan entry IP access list. Render (paket
gratis) tidak punya alamat IP outbound yang tetap, jadi mengizinkan IP
tertentu saja tidak akan bekerja secara andal. Pengaturan yang praktis adalah
mengizinkan akses dari mana saja (`0.0.0.0/0`, "Allow Access from Anywhere").

Ini adalah tukar-tarif (tradeoff) keamanan: siapa pun secara jaringan bisa
mencoba menghubungi cluster ini, bukan hanya server Render. Tradeoff ini
diterima karena akses tetap butuh kredensial database user (email/password)
yang dibuat di langkah sebelumnya — tanpa itu, koneksi ditolak Atlas
walaupun jaringannya diizinkan.

### Mendapatkan connection string

Dari menu **Connect** pada cluster, ambil connection string berbentuk
`mongodb+srv://<user>:<password>@<cluster-host>/...`. Nama database
**`nineteen_shop`** harus disertakan eksplisit di connection string ini
(setelah host, sebelum tanda tanya query string), karena Atlas tidak
menyisipkan nama database secara otomatis. Contoh:

```
mongodb+srv://<user>:<password>@<cluster-host>/nineteen_shop?retryWrites=true&w=majority
```

Connection string inilah yang nanti menjadi nilai `MONGO_URI` di Render.

### Memuat data awal

`mongo-dump.archive` di root repo berisi 10 produk contoh dan satu akun
admin (koleksi `users`). Pulihkan ke Atlas dengan `mongorestore`:

```
mongorestore --uri "mongodb+srv://<user>:<password>@<cluster-host>/nineteen_shop" --archive=mongo-dump.archive --gzip --drop
```

Catatan untuk Windows PowerShell: operator redireksi `<` (seperti pada
`mongorestore --uri "..." --archive --gzip --drop < mongo-dump.archive`)
tidak berfungsi di PowerShell — perintah akan gagal atau berperilaku tidak
terduga. Jalankan perintah ini dari Git Bash, atau tetap di PowerShell tapi
pakai bentuk `--archive=mongo-dump.archive` seperti contoh di atas (tanpa
redireksi `<`).

## 2. Render (backend)

### Membuat Web Service

Buat Web Service baru di Render, hubungkan ke repositori ini.

**Root Directory harus diisi `backend`.** Repositori ini adalah monorepo —
menyimpan aplikasi frontend dan backend dalam satu repo yang sama. Render
mendukung ini secara bawaan lewat pengaturan Root Directory, jadi tidak
perlu memisah repo atau melakukan `git subtree push`. Cukup arahkan Root
Directory ke folder `backend`.

### Build Command dan Start Command

- Build Command: `npm install`
- Start Command: `npm start` — script ini sudah didefinisikan di
  `backend/package.json` sebagai `node server.js`.

Versi Node yang dipakai Render mengikuti field `"engines"` di
`backend/package.json`, yaitu `20.x`.

### Health Check Path

Isi Health Check Path dengan `/api/health`. Endpoint ini didefinisikan di
`backend/server.js` dan sengaja tidak menyentuh database — hanya menjawab
`{ status: 'ok' }` dengan status `200` — supaya Render bisa memastikan
proses backend hidup tanpa bergantung pada koneksi MongoDB saat health
check.

### Environment variables

| Variabel | Efek |
|---|---|
| `MONGO_URI` | Connection string Atlas dari langkah sebelumnya (termasuk nama database `nineteen_shop`). Tanpa ini, backend tidak bisa konek ke database sama sekali. |
| `JWT_SECRET` | Kunci untuk menandatangani dan memverifikasi token JWT yang dipakai fitur login. |
| `CORS_ORIGINS` | Daftar origin (dipisah koma) yang boleh memanggil API dari browser. Dibaca di `backend/server.js` sebagai allowlist untuk middleware `cors`. |
| `ADMIN_NAME` | Nama akun admin yang dibuat oleh `seedAdminUser()` di `backend/seed.js`. |
| `ADMIN_EMAIL` | Email akun admin. |
| `ADMIN_PASSWORD` | Password akun admin. |

`PORT` **tidak perlu** diisi manual — Render menyuntikkan variabel ini
sendiri, dan `backend/server.js` sudah membaca `process.env.PORT` dengan
fallback ke `5000` hanya untuk kondisi variabel ini tidak ada sama sekali.
Mengisi `PORT` secara manual di Render berisiko bentrok dengan port yang
sebenarnya dipakai Render untuk mengarahkan trafik ke service ini.

`JWT_SECRET` harus berupa string acak yang panjang. Mengganti nilai ini
di kemudian hari membuat seluruh token JWT yang sudah diterbitkan menjadi
tidak valid — efeknya, semua orang yang sedang login (termasuk admin)
otomatis logout dan harus login ulang.

**Masalah ayam-dan-telur pada `CORS_ORIGINS`:** domain Netlify belum
diketahui sebelum frontend selesai di-deploy, jadi `CORS_ORIGINS` tidak bisa
diisi dengan benar di percobaan pertama. Nilai ini baru diisi setelah
langkah Netlify pada bagian 3 selesai dan domain final diketahui. Gejala
yang terlihat kalau ini lupa diisi ulang: situs frontend tetap terbuka
normal (halaman termuat sempurna), tapi **setiap** panggilan ke API gagal di
browser (biasanya muncul sebagai error CORS di console, atau request yang
gagal tanpa response yang jelas), sedangkan memanggil endpoint API yang sama
lewat terminal (curl, Postman, dll.) tetap berhasil normal — karena
permintaan non-browser tidak dikenai pemeriksaan CORS oleh browser.

### Paket gratis Render dan cold start

Paket gratis Render mematikan service setelah 15 menit tanpa permintaan.
Permintaan pertama setelah service tidur butuh sekitar satu menit untuk
dijawab, karena Render harus menyalakan ulang service dari kondisi mati.
Bangunkan service ini (buka URL-nya, tunggu responsnya) beberapa menit
sebelum melakukan demo langsung, supaya jeda satu menit itu tidak terjadi
di depan audiens.

## 3. Netlify (frontend)

### Menghubungkan repositori

Hubungkan repositori ini ke Netlify. Konfigurasi build sudah didefinisikan
di `netlify.toml` di root repo, jadi sebagian besar pengaturan terisi
otomatis:

- Base directory: `frontend`
- Build command: `npm run build`
- Publish directory: `build` (relatif terhadap base `frontend`, jadi hasil
  akhirnya adalah `frontend/build`)

### Environment variables

| Variabel | Isi |
|---|---|
| `REACT_APP_API_URL` | URL Render dari bagian 2, ditambah suffix `/api`. Contoh: `https://nama-app.onrender.com/api`. |
| `REACT_APP_GA_MEASUREMENT_ID` | Measurement ID Google Analytics 4, diisi di bagian 4. |
| `REACT_APP_LOGROCKET_APP_ID` | App ID LogRocket, diisi di bagian 5. |

`frontend/src/api/client.js` memakai `REACT_APP_API_URL` sebagai `baseURL`
axios. Kalau variabel ini kosong, kode fallback ke
`window.location.protocol + '//' + window.location.hostname + ':5000/api'`
— fallback ini hanya masuk akal untuk development lokal (localhost, IP LAN,
dll.), bukan untuk production, karena di production frontend dan backend
tidak berada di host yang sama.

**Peringatan: nilai-nilai di atas adalah nilai saat build (build-time),
bukan runtime.** CRA menanam ketiga variabel ini ke dalam bundle JavaScript
saat `npm run build` dijalankan. Mengubah nilai variabel ini di dashboard
Netlify **tidak berpengaruh apa pun** sampai situs di-build ulang — bundle
lama yang sudah ter-deploy tetap memakai nilai lama. Untuk menerapkan nilai
baru, klik **Trigger deploy** (atau **Clear cache and deploy site**) di
dashboard Netlify setelah mengubah environment variable.

### Redirect rule di netlify.toml

`netlify.toml` menyertakan rule ini:

```
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Aplikasi ini adalah single-page application (SPA) — routing antar halaman
ditangani React Router di sisi browser, bukan oleh server. Tanpa rule ini,
membuka link produk secara langsung (misalnya `/produk/haze-aegis-a1b2c3`)
atau me-refresh browser saat berada di path tersebut akan menghasilkan 404,
karena Netlify mencari file fisik di path itu dan tidak menemukannya.
Navigasi yang terjadi dari dalam aplikasi (klik link antar halaman) tetap
normal tanpa rule ini, karena itu ditangani JavaScript di browser — masalah
baru kelihatan lewat direct link atau refresh, itulah sebabnya rule ini
mudah terlewat saat testing hanya lewat klik-klik di dalam aplikasi.

## 4. Google Analytics 4

### Membuat property dan Measurement ID

Buat property baru di Google Analytics, lalu buat Web data stream di
dalamnya untuk memperoleh Measurement ID berformat `G-XXXXXXXXXX`.

### Ke mana nilai ini diisi

Measurement ID ini menjadi nilai `REACT_APP_GA_MEASUREMENT_ID` di Netlify
(bagian 3), lalu dibaca `frontend/src/analytics/index.js` untuk memanggil
`ReactGA.initialize(GA_MEASUREMENT_ID)`.

### Pencatatan page view per pergantian route

`frontend/src/components/AnalyticsTracker.js` memanggil `trackPageView`
setiap kali `location` (dari `useLocation` React Router) berubah. Ini
disengaja: karena aplikasi ini SPA, tanpa pemanggilan eksplisit ini, Google
Analytics hanya mencatat satu kunjungan per sesi browser (saat halaman
pertama kali dimuat), bukan setiap kali pengguna berpindah halaman di dalam
aplikasi.

### Perilaku tanpa variabel ini

Kalau `REACT_APP_GA_MEASUREMENT_ID` kosong, `initAnalytics()` di
`frontend/src/analytics/index.js` tidak pernah memanggil
`ReactGA.initialize`, jadi `trackPageView` menjadi no-op (langsung
`return` karena `gaReady` tetap `false`). Ini sebabnya development lokal
dan `npm test` tidak pernah mengirim data apa pun ke Google Analytics —
variabel ini memang sengaja dikosongkan di kedua konteks tersebut.

### Cara memastikan berfungsi

Buka laporan **Realtime** di Google Analytics, lalu buka situs production.
Kunjungan seharusnya muncul di laporan ini dalam beberapa detik.

## 5. LogRocket

### Membuat aplikasi dan App ID

Buat aplikasi baru di LogRocket untuk memperoleh App ID.

### Ke mana nilai ini diisi

App ID ini menjadi nilai `REACT_APP_LOGROCKET_APP_ID` di Netlify (bagian
3), lalu dibaca `frontend/src/analytics/index.js` untuk memanggil
`LogRocket.init(LOGROCKET_APP_ID, {...})`.

### Apa yang direkam dan apa yang sengaja tidak

Konfigurasi di `frontend/src/analytics/index.js` membatasi perekaman secara
eksplisit:

- `dom.inputSanitizer: true` — isian field input disamarkan (masked).
  Ini penting karena halaman Masuk dan Daftar berisi password, dan
  LogRocket secara bawaan bisa merekam ketikan pengguna.
- `network.requestSanitizer` — header `Authorization` pada request diganti
  dengan string `'[dibuang]'` sebelum dikirim ke LogRocket, supaya token
  JWT tidak ikut terekam.
- `network.responseSanitizer` — field `token` pada body response (kalau
  ada dan berbentuk objek) diganti dengan `'[dibuang]'`.
- `identifyUser(accountId)` hanya mengirim id akun ke LogRocket (dan Google
  Analytics) untuk mengidentifikasi sesi — **tidak pernah** nama atau
  email pengguna.

### Cara memastikan berfungsi

Buka dashboard LogRocket setelah membuka dan memakai situs production.
Sesi baru seharusnya muncul di daftar sesi dalam beberapa menit.

## 6. Verifikasi setelah deploy

Kerjakan checklist ini langsung di browser, terhadap situs production
(bukan localhost). Rute yang dipakai: `/masuk` untuk login, `/daftar` untuk
registrasi, `/akun` untuk halaman akun, dan `/admin` untuk administrasi.

- [ ] Halaman publik (Beranda `/`, Daftar Produk `/produk`, Detail Produk
      `/produk/:slug`) terbuka tanpa perlu login.
- [ ] Buka link detail produk secara **langsung** (paste URL, bukan klik
      dari menu), lalu refresh browser di halaman itu — keduanya harus
      tetap menampilkan halaman produk, bukan 404.
- [ ] Registrasi akun baru lewat `/daftar` menghasilkan akun dengan role
      `customer`.
- [ ] Akun `customer` tersebut bisa membuka `/akun`, tapi ditolak saat
      membuka `/admin`.
- [ ] Login sebagai admin (kredensial dari `ADMIN_EMAIL` / `ADMIN_PASSWORD`
      yang diisi di Render) berhasil membuka `/admin`, dan dari sana bisa
      menambah, mengubah, dan menghapus produk.
- [ ] Setelah logout, percobaan memanggil endpoint tulis produk (create,
      update, delete) ditolak kembali.
- [ ] Kalau Google Analytics dan LogRocket sudah dikonfigurasi: kunjungan
      muncul di laporan Realtime Google Analytics, dan sesi muncul di
      dashboard LogRocket.

## 7. Kegagalan umum dan cara mengenalinya

| Gejala | Kemungkinan penyebab |
|---|---|
| Situs frontend termuat normal, tapi **semua** panggilan API gagal di browser (biasanya terlihat sebagai error CORS di console) sementara endpoint yang sama berhasil dipanggil lewat curl/Postman | `CORS_ORIGINS` di Render belum diperbarui dengan domain Netlify yang benar (lihat bagian 2). |
| Membuka link deep link (misalnya `/produk/<slug>`) langsung atau me-refresh di path itu menghasilkan 404 | Redirect rule di `netlify.toml` tidak diterapkan — periksa apakah build Netlify benar-benar memakai `netlify.toml` ini (base directory harus `frontend`, lihat bagian 3). |
| Setiap request yang menyentuh database (produk, login, registrasi) mengembalikan 500 | `MONGO_URI` salah (typo, password salah, atau nama database `nineteen_shop` tidak disertakan), atau Network Access di Atlas belum mengizinkan akses dari mana saja (lihat bagian 1). |
| Login selalu gagal, termasuk dengan kredensial admin yang benar | `JWT_SECRET` tidak diisi di Render, atau akun admin memang belum pernah dimuat ke Atlas (langkah `mongorestore` di bagian 1 belum dijalankan, atau dijalankan ke database/cluster yang salah). |
| Request pertama setelah situs tidak diakses beberapa saat menggantung (hang) sekitar satu menit sebelum akhirnya merespons | Normal untuk paket gratis Render — service sedang bangun dari kondisi tidur (lihat bagian 2). Bukan bug, tapi perlu diantisipasi sebelum demo langsung. |
