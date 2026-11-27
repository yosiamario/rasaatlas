# RasaAtlas 🍜☕

**Katalog kuliner Semarang dalam bentuk Progressive Web App.**
24 tempat pilihan — warung legendaris, kafe, restoran, dan jajanan — lengkap dengan
harga, rating, jam buka, deskripsi, dan titik peta. Bisa dipasang di layar utama dan
tetap terbuka saat offline.

![Beranda RasaAtlas](docs/screenshots/01-beranda-desktop.png)

---

## ✨ Fitur

- **Backend REST API sendiri** (Express + Supabase PostgreSQL) dengan data 24 tempat & 4 kategori.
- **Autentikasi** daftar/masuk (JWT + bcrypt). Halaman profil menampilkan nama, NIM,
  dan mata kuliah sesuai akun yang sedang masuk.
- **Kontribusi tempat**: pengguna yang sudah masuk bisa menambah warung/kafe baru lewat
  form + pemilih titik peta. Tempat kiriman tampil dengan label **Baru** dan nama
  kontributor.
- **6 halaman utama**: Beranda, List Tempat, Detail Tempat, List Kategori,
  Detail Kategori, Profil/About — ditambah halaman Masuk, Daftar, dan 404.
- **Pencarian & filter** berdasarkan kata kunci, kategori, dan urutan (rating, harga, nama).
- **Peta Leaflet** di halaman detail + tautan rute ke Google Maps.
- **Laporan tempat**: pengguna masuk bisa melaporkan tempat **tutup permanen**, **pindah
  alamat** (lengkap dengan titik peta baru), **klaim usaha sendiri**, **menu/item baru**,
  atau **informasi lain** — dengan foto bukti opsional.
- **Kontras dark mode**: teks di atas latar gelap (detail tempat, profil, CTA, badge kategori)
  tetap berwarna terang saat mode gelap, sehingga tidak hilang.
- **Status buka terbaca**: pill "Buka Sekarang"/"Sedang Tutup" memakai latar putih solid
  agar tidak tembus gambar, dan labelnya benar-benar mengikuti bahasa (Inggris: "Open Now"/"Closed").
- **Nama lengkap valid**: pendaftaran & ubah profil menolak angka/simbol (huruf, spasi,
  tanda hubung, apostrof, dan titik saja), serta kontras teks halaman masuk/daftar di mode gelap
  diperbaiki agar lebih mudah dibaca.
- **Galeri & menu opsional**: saat menambah/mengedit tempat bisa unggah **sampai 6 foto**
  dan menulis daftar menu; keduanya tampil di halaman detail pada bagian **Galeri & menu**.
  Foto dikompres dan disimpan sebagai data URL di database, jadi tidak hilang saat server
  di-restart atau di-deploy ke serverless.
- **Ulasan lengkap**: ulasan bisa **diedit** (termasuk mengubah rating) dan diberi **foto**;
  tombol Edit muncul pada ulasan milik sendiri (admin juga bisa mengedit).
- **CRUD kontribusi**: tempat buatan sendiri bisa dilihat, diedit, **diarsipkan/dipulihkan**,
  atau dihapus lewat Profil → Kontribusi Saya. Tempat berarsip tidak tampil di katalog publik.
  **Admin juga bisa mengarsipkan/memulihkan tempat mana pun** lewat panel Moderasi (tab
  "Diarsipkan") atau langsung dari halaman detail tempat.
- **Verifikasi admin**: panel admin menerima laporan, mencocokkannya dengan fakta lapangan
  (tautan Google Maps), lalu memilih tindakan. Hasil verifikasi langsung diterapkan ke data
  tempat: ditandai tutup permanen, alamat/titik diperbarui, menu ditambahkan, atau akun
  pelapor menjadi pemilik terverifikasi.
- **PWA**: manifest, ikon 192/512/maskable, service worker (Workbox), install prompt,
  dan halaman yang tetap bisa dibuka offline.
- **Status loading / error / data kosong** di semua halaman, dengan retry.
- **Bottom navigation** fixed, aman untuk safe-area iPhone.
- Responsif: 1 kolom di ponsel, grid di desktop; mendukung `prefers-reduced-motion`.

### Tangkapan layar

| Beranda (ponsel) | Daftar tempat (ponsel) | Profil (ponsel) |
| --- | --- | --- |
| <img src="docs/screenshots/02-beranda-mobile.png" width="240" alt="Beranda RasaAtlas di ponsel" /> | <img src="docs/screenshots/10-tempat-mobile.png" width="240" alt="Daftar tempat di ponsel" /> | <img src="docs/screenshots/14-profil-mobile.png" width="240" alt="Profil akun di ponsel" /> |

| Tambah tempat (ponsel) | Pilih titik peta (ponsel) | Detail tempat kontribusi |
| --- | --- | --- |
| <img src="docs/screenshots/16-tambah-tempat-mobile.png" width="240" alt="Form tambah tempat di ponsel" /> | <img src="docs/screenshots/17-tambah-tempat-map-mobile.png" width="240" alt="Pemilih titik lokasi di peta" /> | <img src="docs/screenshots/18-detail-kontribusi-mobile.png" width="240" alt="Detail tempat kiriman pengguna dengan label Baru" /> |

Semua tangkapan layar ada di [`docs/screenshots/`](docs/screenshots/) (desktop 1440px
dan ponsel 390px), termasuk halaman detail, kategori, masuk, daftar, serta alur
kontribusi tempat (`15`–`20`).

**Logo:** konsep baru dari awal — sebuah **penanda lokasi atlas** berwarna emas dengan
**titik di tengahnya**, dilingkari jalur putus-putus seperti rute peta.
Bentuknya besar dan sederhana agar tetap jelas di ukuran 40px. Sumber: `frontend/public/icons/logo-baru.svg`
(dipakai header, favicon, boot screen, dan fallback ke `logo.svg`). Ikon PWA,
apple-touch-icon, dan maskable ikon dibuat ulang dari logo baru dengan `npm run icons`.

---

## 🧱 Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8, Leaflet, lucide-react |
| PWA | vite-plugin-pwa 2 (Workbox), Web App Manifest |
| Backend | Node.js 20+, Express 5, `pg`, JWT, bcryptjs |
| Database | Supabase PostgreSQL (connection pooler) |
| Data awal | OpenStreetMap / Overpass API + kurasi manual |
| Foto | Wikimedia Commons (lihat `docs/CREDITS-FOTO.md`) |

---

## 📁 Struktur repositori

```
rasaatlas/
├── backend/                 API Express + Supabase PostgreSQL
│   ├── data/seed.json       sumber data 24 tempat & 4 kategori
│   ├── db/schema.sql        skema Supabase (tabel, indeks, RLS)
│   ├── db/migrations/       migrasi incremental + pencatatan versi
│   ├── test/                uji integrasi API (node:test)
│   ├── scripts/migrate.mjs  CLI `npm run migrate`
│   ├── src/
│   │   ├── app.js           konfigurasi Express + CORS + error handler
│   │   ├── index.js         entry point server (init DB → listen)
│   │   ├── db.js            pool `pg`, query helper, pemanggil migrasi
│   │   ├── migrate.js       runner migrasi (`schema_migrations`)
│   │   ├── seed.js          impor data awal
│   │   ├── mappers.js       normalisasi field (default "Tidak diketahui")
│   │   ├── routes/          tempat.js, kategori.js, auth.js, laporan.js
│   │   └── middleware/      requireAuth (JWT)
│   └── package.json
├── frontend/                React + Vite + PWA
│   ├── public/images/       24 foto tempat + placeholder
│   ├── src/
│   │   ├── pages/           Beranda, TempatList, TempatDetail, TambahTempat,
│   │   │                    LaporkanTempat, LaporanSaya, LaporanAdmin,
│   │   │                    KontribusiSaya, ModerasiAdmin, KategoriList,
│   │   │                    KategoriDetail, Profil, Login, Register, NotFound
│   │   ├── components/      Layout, BottomNav, TempatCard, LeafletMap, dll.
│   │   ├── context/         AuthContext
│   │   ├── hooks/           useApi, useOnline, useInstallPrompt, useDebouncedValue
│   │   └── lib/             klien fetch API + formatter
│   ├── scripts/             unduh foto & generate ikon
│   └── vite.config.js       manifest + service worker
├── scripts/                 query Overpass & data mentah OSM
├── docs/                    kredit foto, panduan deploy, panduan Supabase, screenshot
├── render.yaml              blueprint deploy API ke Render
└── README.md
```

---

## 🚀 Menjalankan di lokal

Prasyarat: **Node.js 20.19+** (disarankan 24), npm, Git.

### 1. Supabase

Buat project Supabase dan salin connection string (session pooler). Panduan lengkap:
**[docs/SUPABASE.md](docs/SUPABASE.md)**.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
# isi DATABASE_URL di .env dengan connection string Supabase
npm run migrate             # opsional — menerapkan skema & migrasi tanpa menjalankan server
npm start                   # migrasi + seed otomatis, lalu http://localhost:4000
npm test                    # uji integrasi API terhadap database di DATABASE_URL
```

Ingin mengisi data secara manual?

```bash
npm run seed                # upsert 24 tempat + 4 kategori + akun demo
npm run seed:reset          # hapus semua data dulu
```

Cek cepat: buka <http://localhost:4000/health> → `{"status":"ok","database":"supabase","tempat":24,...}`.

`.env` backend:

```env
PORT=4000
CORS_ORIGIN=http://localhost:5173,http://localhost:4173
JWT_SECRET=ganti-dengan-string-acak-yang-panjang
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
```

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env        # isi VITE_API_BASE_URL=http://localhost:4000
npm run dev                 # http://localhost:5173
```

Build produksi & pratinjau:

```bash
npm run build
npm run preview             # http://localhost:4173 (service worker aktif)
```

### 4. Akun demo

| Email | Password |
| --- | --- |
| `demo@rasaatlas.id` | `admin12345` |

Bisa juga mendaftar akun baru di `/daftar`; nama + NIM akan muncul di halaman Profil.
Setelah masuk, tombol **Tambah tempat** tersedia di header, halaman katalog, dan profil.

---

## 🔌 Endpoint API

Base URL lokal: `http://localhost:4000`

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/health` | Status server & jumlah tempat |
| GET | `/tempat` | Daftar tempat (bisa difilter) |
| GET | `/tempat/:id` | Detail tempat berdasarkan **id** atau **slug** + 3 tempat terkait (termasuk galeri & menu) |
| PATCH | `/tempat/:id/arsip` | Arsipkan/pulihkan tempat milik sendiri (Bearer token) |
| POST | `/tempat` | Tambah tempat baru (Bearer token) |
| GET | `/tempat/:id/ulasan` | Daftar ulasan sebuah tempat |
| POST | `/tempat/:id/ulasan` | Beri/perbarui ulasan, rating, dan foto (Bearer token) |
| PUT | `/tempat/:id/ulasan/:ulasanId` | Edit ulasan milik sendiri (Bearer token) |
| GET | `/kategori` | Semua kategori + jumlah tempat + foto sampel |
| GET | `/kategori/:id/tempat` | Tempat dalam kategori (id atau slug) |
| GET | `/kategori/:id` | Detail satu kategori |
| GET | `/laporan/saya` | Riwayat laporan milik pengguna yang masuk |
| POST | `/laporan` | Kirim laporan tempat (Bearer token) |
| GET | `/laporan` | Semua laporan untuk admin (filter `status`, `jenis`, `tempat_id`, `q`) |
| GET | `/laporan/:id` | Detail laporan (pelapor atau admin) |
| PATCH | `/laporan/:id/verifikasi` | Admin menyetujui/menolak + memilih tindakan (Bearer token admin) |
| POST | `/auth/register` | Daftar akun baru → `{ token, user }` |
| POST | `/auth/login` | Masuk → `{ token, user }` |
| GET | `/auth/me` | Profil akun aktif (Bearer token) |
| PUT | `/auth/me` | Ubah nama, NIM, bio (Bearer token) |

### Query parameter `GET /tempat`

| Parameter | Contoh | Keterangan |
| --- | --- | --- |
| `q` | `soto` | Cari di nama, alamat, deskripsi |
| `kategori` | `tradisional` | Slug atau id kategori |
| `populer` | `1` | Hanya tempat unggulan |
| `min_rating` | `4.5` | Rating minimum |
| `max_harga` | `30000` | Harga maksimum |
| `sort` | `rating` | `populer`, `rating`, `harga`, `harga_desc`, `nama`, `terbaru` |
| `limit` | `24` | 1–100 (default 50) |
| `offset` | `0` | Untuk paginasi |

### Body `POST /tempat`

Wajib menyertakan header `Authorization: Bearer <token>`. Rating tidak dikirim klien;
tempat baru tersimpan dengan `rating = 0`, `sumber = "pengguna"`, dan label **Baru**.

```json
{
  "nama": "Warung Soto Pak Slamet",
  "kategori_id": 1,
  "alamat": "Jl. Pandanaran No. 12, Semarang Tengah",
  "harga": 15000,
  "jam_buka": "07.00–21.00",
  "deskripsi": "Soto ayam dengan kuah bening dan sate telur puyuh.",
  "foto_url": "https://contoh.com/foto.jpg",
  "lat": -6.9836,
  "lng": 110.4092
}
```

`foto_url` dan koordinat opsional. Jika salah satu dari `lat`/`lng` diisi, keduanya
wajib diisi. Field opsional tambahan: `menu` (teks, satu menu per baris, maks 1000 karakter)
dan `foto_tambahan` (array maksimal 6 URL gambar) untuk bagian **Galeri & menu**.

Ulasan menerima `{ rating: 1–5, komentar, foto_url }`. `POST /tempat/:id/ulasan`
membuat atau memperbarui ulasan milik pengguna; `PUT /tempat/:id/ulasan/:ulasanId`
mengubah rating/komentar/foto secara eksplisit. `PATCH /tempat/:id/arsip` menerima
`{ "arsip": true | false }`.

### Contoh

```bash
curl "http://localhost:4000/tempat?kategori=kafe&sort=rating&limit=5"
curl "http://localhost:4000/tempat/soto-bangkong"
curl "http://localhost:4000/kategori/tradisional/tempat"

curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@rasaatlas.id","password":"admin12345"}'

# simpan token dari respons, lalu:
curl -X POST http://localhost:4000/tempat \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"nama":"Warung Baru","kategori_id":1,"alamat":"Jl. Pandanaran No. 12","harga":15000}'
```

Respons daftar selalu berbentuk:

```json
{ "data": [ ... ], "meta": { "total": 8, "limit": 50, "offset": 0 } }
```

Semua field kosong sudah dinormalisasi menjadi `"Tidak diketahui"` (atau `null` untuk
koordinat), sehingga UI tidak pernah menampilkan `undefined`.

Koleksi Postman siap impor: **`docs/RasaAtlas.postman_collection.json`**.

### Alur laporan & verifikasi

`POST /laporan` (Bearer token) menerima:

```json
{
  "tempat_id": 12,
  "jenis": "pindah",
  "deskripsi": "Warung pindah ke Jl. Pandanaran No. 45 sejak Maret 2026.",
  "alamat_baru": "Jl. Pandanaran No. 45, Semarang Tengah",
  "lat_baru": -6.9836,
  "lng_baru": 110.4092,
  "menu_usulan": "Soto ayam, sate telur puyuh",
  "bukti_url": "/uploads/1760000000000-....jpg"
}
```

`jenis`: `tutup_permanen` | `pindah` | `klaim_usaha` | `menu_baru` | `info_lain`.
`lat_baru`/`lng_baru` wajib pasangan; `alamat_baru` wajib untuk `pindah`; `menu_usulan`
wajib untuk `klaim_usaha`/`menu_baru`; `bukti_url` opsional (unggah dulu lewat `POST /upload`).
Laporan ganda yang masih `pending` untuk tempat & jenis yang sama ditolak (409).

`PATCH /laporan/:id/verifikasi` (admin) menerima `{ status, tindakan, catatan_admin }`.
Status: `approved` | `rejected`. Tindakan yang tersedia:

| Tindakan | Efek ke data tempat |
| --- | --- |
| `tidak_ada_perubahan` | Hanya menyimpan catatan verifikasi |
| `ditandai_tutup` | `status = 'tutup'` (tetap tampil dengan label **Tutup permanen**) |
| `alamat_diperbarui` | Alamat dan koordinat tempat diganti sesuai laporan |
| `menu_ditambahkan` | Menu ditambahkan ke kolom `menu` tempat |
| `pemilik_diverifikasi` | Pelapor menjadi `dibuat_oleh` (bisa mengedit tempat) + menu ditambahkan |

Admin bebas memilih tindakan yang sesuai fakta lapangan, tidak harus sama dengan jenis
laporan. Semua perubahan tercatat di `catatan_moderasi` tempat.

---

## 🗄️ Skema database

Skema lengkap ada di [`backend/db/schema.sql`](backend/db/schema.sql). Ringkasnya:

```sql
kategori (id, slug, nama, ikon, deskripsi)

tempat   (id, slug, nama, kategori_id → kategori.id, alamat, harga, rating,
          deskripsi, foto_url, foto_tambahan (JSON array), lat, lng, jam_buka,
          populer, osm_id, menu, dibuat_oleh → users.id,
          sumber 'kurasi'|'pengguna', status 'approved'|'pending'|'rejected'|'tutup'|'arsip',
          created_at)

users    (id, nama, email UNIQUE, password_hash, nim, bio, role, avatar_url, created_at)

laporan  (id, tempat_id → tempat.id, user_id → users.id, jenis, deskripsi,
          alamat_baru, lat_baru, lng_baru, menu_usulan, bukti_url,
          status 'pending'|'approved'|'rejected', catatan_admin, tindakan,
          verified_by → users.id, verified_at, created_at)

ulasan   (id, tempat_id → tempat.id, user_id → users.id, rating, komentar,
          foto_url, created_at, updated_at)
```

Seed ulang:

```bash
cd backend
npm run seed          # idempoten (upsert)
npm run seed:reset    # hapus lalu isi ulang; akun pengguna juga dihapus
```

### Migrasi

`npm run migrate` (dan setiap `npm start`) menjalankan migrasi yang belum
diterapkan, lalu mencatat versinya di tabel `schema_migrations`:

| Versi | File | Isi |
| --- | --- | --- |
| `001_init` | `backend/db/schema.sql` | Tabel `users`, `kategori`, `tempat`, indeks, RLS |
| `002_fitur_lengkap` | `backend/db/migrations/002_fitur_lengkap.sql` | Role/avatar admin, status tempat, favorit, ulasan, reset password |
| `003_laporan_tempat` | `backend/db/migrations/003_laporan_tempat.sql` | Tabel `laporan`, kolom `menu`, indeks verifikasi |
| `004_galeri_menu_ulasan` | `backend/db/migrations/004_galeri_menu_ulasan.sql` | `foto_tambahan` di `tempat`, `foto_url` di `ulasan` |
| berikutnya | `backend/db/migrations/NNN_*.sql` | Perubahan skema incremental |

Menambah kolom/tabel baru cukup dengan file baru di `db/migrations/`, lihat
[`backend/db/migrations/README.md`](backend/db/migrations/README.md).

---

## 🌐 Deploy

Ringkasan (detail langkah ada di **[docs/DEPLOY.md](docs/DEPLOY.md)** dan
**[docs/SUPABASE.md](docs/SUPABASE.md)**):

1. **Database → Supabase** — buat project, jalankan `backend/db/schema.sql` (atau
   biarkan server membuatnya), lalu isi `DATABASE_URL` di Render. Data akun dan
   tempat kiriman pengguna tersimpan permanen.
2. **API → Render** — gunakan `render.yaml`, set `DATABASE_URL`, `JWT_SECRET`
   (generate), dan `CORS_ORIGIN` ke domain Vercel.
3. **Frontend → Vercel** — root directory `frontend`, tambahkan environment
   `VITE_API_BASE_URL=https://<api-kamu>.onrender.com`, lalu deploy. `vercel.json`
   sudah menangani SPA rewrite, cache aset, dan header service worker.
4. **Urutan penting:** siapkan Supabase → deploy API → deploy frontend → salin domain
   frontend ke `CORS_ORIGIN` API → redeploy API bila perlu.
5. **Verifikasi:** buka DevTools → Application → Manifest & Service Workers, lalu
   jalankan Lighthouse (mode Navigation, kategori PWA) dan coba “Install app”.

Alternatif: Netlify/GitHub Pages untuk frontend (sama-sama HTTPS) dan Railway/Fly.io
untuk API. Yang wajib: **HTTPS**, CORS yang mengizinkan domain frontend, dan
`DATABASE_URL` Supabase di server.

> Catatan: Render free boleh restart kapan saja, tetapi data tetap aman karena berada
> di Supabase. Database SQLite lama (`backend/data/rasaatlas.db`) tidak dipakai lagi.

---

## 📱 Checklist PWA

- [x] `manifest.webmanifest` — nama, `short_name`, ikon 192 & 512 (plus maskable),
      `theme_color`, `background_color`, `display: standalone`, `start_url`.
- [x] Service worker via `vite-plugin-pwa` — precache app shell, `NetworkFirst` untuk
      API, `CacheFirst` untuk gambar & tile peta.
- [x] Offline: halaman yang sudah dikunjungi tetap terbuka; banner “Mode offline”.
- [x] Install prompt + petunjuk iOS.
- [x] HTTPS saat deploy (Vercel/Render).
- [x] Bottom navigation `position: fixed` + safe-area.
- [x] Loading, error, dan empty state di setiap halaman.

### Menguji offline

1. `npm run build && npm run preview`
2. Buka beranda dan satu detail tempat.
3. DevTools → Network → **Offline** → refresh. Data yang sudah di-cache tetap tampil,
   dan banner offline muncul.

### Lighthouse

```bash
npx lighthouse http://localhost:4173 --view --preset=desktop
```

Target: kategori **PWA** hijau (installable, service worker aktif, HTTPS/`localhost`).
Skor dapat berbeda di akun Vercel karena header cache; lihat `docs/DEPLOY.md`.

---

## 🗺️ Asal data

1. Query Overpass API untuk `amenity=restaurant|cafe|fast_food` di bounding box
   Semarang (lihat `scripts/fetch-osm.mjs`, hasil di `scripts/raw-osm.json`).
2. 24 tempat dipilih dari 369 hasil berdasarkan kelengkapan tag (alamat, telepon,
   jam buka, koordinat) dan keterwakilan kategori.
3. Field yang tidak tersedia di OSM (harga, rating, deskripsi, foto) diisi manual
   sebagai data kurasi pembelajaran. Rating bersifat ilustratif, bukan hasil survei.
4. Foto adalah **ilustrasi hidangan** dari Wikimedia Commons, bukan foto lokasi.
   Atribusi lengkap: **`docs/CREDITS-FOTO.md`**. Data peta © kontributor OpenStreetMap
   (ODbL).

---

## 🧪 Pengujian

### Uji integrasi API

```bash
cd backend
npm test
```

`test/api.test.mjs` memakai `node:test` dan server HTTP di port acak. Seluruh
permintaan diarahkan ke database pada `DATABASE_URL`; bila variabel itu kosong,
pengujian dilewati.

| Kelompok | Yang diuji |
| --- | --- |
| Migrasi | `schema_migrations` terisi dan migrasi kedua tidak menerapkan ulang |
| Baca data | `/health`, list + `meta`, detail berdasarkan slug, 404 |
| Auth | registrasi, email ganda (409), password salah (401), `PUT /auth/me` |
| Tambah tempat | wajib login (401), validasi nama/koordinat/kategori (400), simpan 201 dengan `sumber=pengguna`, `dibuat_oleh`, `kontributor`, rating 0, muncul di pencarian & urutan terbaru, slug unik berakhiran `-2` |
| Laporan | kirim laporan `pindah` (201, status `pending`), cegah duplikat (409), akses admin (403 untuk user biasa), verifikasi admin (200) dan alamat/titik tempat ikut berubah |
| Nama lengkap | angka pada nama ditolak saat daftar dan ubah profil (400) |
| Galeri & menu | `PUT /tempat` menyimpan `foto_tambahan` dan `menu`, keduanya muncul di detail (200) |
| Ulasan | `PUT /ulasan/:id` mengubah rating + foto (200), daftar ulasan ikut berubah |
| Arsip | `PATCH /tempat/:id/arsip` menyembunyikan tempat dari katalog, lalu memulihkannya (200) |

Data uji memakai email unik dan dihapus kembali di akhir, sehingga database
tidak terisi sampah.

### Uji manual UI

| Skenario | Langkah | Hasil yang diharapkan |
| --- | --- | --- |
| Guard login | Buka `/tempat/tambah` tanpa masuk | Dialihkan ke `/masuk`, lalu kembali ke form |
| Simpan tempat | Isi form, klik peta, **Simpan tempat** | Pindah ke detail dengan banner sukses dan label **Baru** |
| Validasi | Kirim nama 1 karakter atau harga negatif | Pesan error di atas tombol simpan, data tidak tersimpan |
| Kontributor | Buka detail tempat baru | “Ditambahkan oleh …” dan tombol tambah hanya untuk pengguna masuk |
| Persistensi | Muat ulang detail setelah server restart | Tempat baru tetap ada (tersimpan di PostgreSQL) |

Alur di atas juga terdokumentasi lewat screenshot `15`–`20` di
[`docs/screenshots/`](docs/screenshots/).

---

## ✅ Status pengerjaan

| Tahap | Status |
| --- | --- |
| 1. Persiapan (judul, repo, tooling) | ✅ struktur repo siap; tinggal push ke GitHub |
| 2. Data (Overpass, 24 tempat, CSV/JSON) | ✅ `scripts/raw-osm.json` + `backend/data/seed.json` |
| 3. Backend (Express, Supabase, endpoint, CORS, deploy) | ✅ kode + migrasi + 20 uji integrasi (`npm test`), termasuk laporan, galeri/menu, edit ulasan, dan arsip; deploy mengikuti `docs/DEPLOY.md` |
| 7. Laporan tempat & verifikasi admin | ✅ form laporan (tutup/pindah/klaim/menu/lain), panel verifikasi admin, dan penerapan hasil ke data tempat |
| 4. Frontend PWA (React, router, 6 halaman, Leaflet) | ✅ termasuk login/daftar dan tambah tempat |
| 5. Fitur PWA (manifest, service worker, HTTPS, Lighthouse) | ✅ siap; jalankan Lighthouse setelah deploy |
| 6. Penyelesaian (profil, README, push, demo) | ✅ profil per akun + README; screenshot di `docs/screenshots/` |

---

## 📄 Lisensi

Kode proyek: MIT (lihat `LICENSE`). Data OpenStreetMap: ODbL. Foto: lisensi
masing-masing seperti tercantum di `docs/CREDITS-FOTO.md`.
