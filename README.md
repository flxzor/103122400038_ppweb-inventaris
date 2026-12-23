# Inventaris Toko

Aplikasi web inventaris toko: backend NestJS, frontend React + Vite, database PostgreSQL (Neon), dan asisten AI memakai Gemini.

## Fitur

- Registrasi dan login pengguna (JWT, password di-hash dengan bcrypt).
- CRUD kategori dan produk, termasuk SKU unik, harga, stok, dan stok minimum.
- Pencarian produk, filter kategori, filter stok menipis, dan paginasi.
- Chatbot AI untuk tanya stok, cari produk, serta tambah/ubah/hapus produk dan kategori lewat percakapan.
- Tampilan otomatis kembali ke halaman login saat token kedaluwarsa.
- Pembatasan request: 100 request/menit per IP; login dan chat AI 10 request/menit.

## Struktur Proyek

```
.
├── inventaris-be/   Backend NestJS + Prisma (prefix rute: /api)
├── inventaris-fe/   Frontend React + Vite
└── vercel.json      Konfigurasi deploy Vercel (2 service)
```

## Teknologi

- Backend: NestJS 12, Prisma 6, PostgreSQL, JWT, Passport, class-validator, helmet, throttler, Vitest, oxlint.
- Frontend: React 19, TypeScript, Vite 8, oxlint.
- AI: Gemini API (default model `gemini-3.5-flash-lite`).

## Menjalankan di Lokal

Butuh Node.js 20 atau lebih baru.

### 1. Backend

```bash
cd inventaris-be
npm install
cp .env.example .env      # lalu isi nilainya
npx prisma generate
npx prisma migrate deploy
npm run start:dev         # jalan di http://localhost:3001
```

### 2. Frontend

```bash
cd inventaris-fe
npm install
npm run dev               # jalan di http://localhost:5173
```

Saat development, Vite meneruskan `/api` ke `http://localhost:3001`. Di production, frontend memanggil `/api` dengan origin yang sama; bisa dioverride lewat `VITE_API_URL`.

## Environment Variable Backend

Lihat `inventaris-be/.env.example`.

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | Koneksi PostgreSQL (di Neon: koneksi pooled, berakhiran `-pooler`). |
| `DATABASE_URL_UNPOOLED` | Ya | Koneksi langsung ke database (dipakai Prisma untuk migrasi). |
| `JWT_SECRET` | Ya | Secret untuk menandatangani token. Aplikasi menolak start jika kosong. |
| `JWT_EXPIRES_IN` | Tidak | Masa berlaku token, misalnya `1d`. |
| `GEMINI_API_KEY` | Ya untuk AI | API key Gemini dari Google AI Studio. |
| `GEMINI_MODEL` | Tidak | Model Gemini; default `gemini-3.5-flash-lite`. |
| `CORS_ORIGIN` | Tidak | Origin frontend untuk CORS; default `http://localhost:5173`. |
| `PORT` | Tidak | Port backend; default `3001`. |

## Endpoint API

Semua rute diawali `/api`. Rute selain `/api/auth/*` butuh header `Authorization: Bearer <token>`.

| Method | Path | Keterangan |
| --- | --- | --- |
| POST | `/api/auth/register` | Daftar pengguna baru. |
| POST | `/api/auth/login` | Login, mengembalikan `accessToken` dan `user`. |
| GET | `/api/categories` | Daftar kategori. |
| GET | `/api/categories/:id` | Detail kategori. |
| POST | `/api/categories` | Tambah kategori. |
| PATCH | `/api/categories/:id` | Ubah kategori. |
| DELETE | `/api/categories/:id` | Hapus kategori (ditolak jika masih dipakai produk). |
| GET | `/api/products` | Daftar produk. Query: `search`, `categoryId`, `lowStock`, `skip`, `take` (maks 100). |
| GET | `/api/products/:id` | Detail produk. |
| POST | `/api/products` | Tambah produk. |
| PATCH | `/api/products/:id` | Ubah produk. |
| DELETE | `/api/products/:id` | Hapus produk. |
| POST | `/api/ai/chat` | Kirim pesan `{ "message": "..." }`, dibalas `{ "reply": "..." }`. |

## Perintah Penting

Backend (`inventaris-be`):

| Perintah | Fungsi |
| --- | --- |
| `npm run start:dev` | Jalankan server dengan watch mode. |
| `npm run build` | Build ke `dist/`. |
| `npm run start:prod` | Jalankan hasil build. |
| `npm run lint` | Jalankan oxlint. |
| `npm run test` | Unit test (Vitest). |
| `npm run test:e2e` | Test end-to-end (butuh database dan `.env`). |

Frontend (`inventaris-fe`):

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Jalankan server development. |
| `npm run build` | Cek tipe lalu build ke `dist/`. |
| `npm run preview` | Pratinjau hasil build. |
| `npm run lint` | Jalankan oxlint. |

## Deploy ke Vercel

Satu project Vercel berisi dua service, diatur di `vercel.json`:

- `inventaris-be` (folder `inventaris-be`, framework `nestjs`, build `npx prisma generate && npm run build`, output `dist`).
- `inventaris-fe` (folder `inventaris-fe`, framework `vite`, build `npm run build`, output `dist`).

Rewrite: `/api/*` ke `inventaris-be`, sisanya ke `inventaris-fe`.

Di Vercel, isi environment variable berikut untuk Production dan Preview: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `GEMINI_API_KEY`, `GEMINI_MODEL`.

Migrasi database dijalankan dari lokal ke database Neon:

```bash
cd inventaris-be
npx prisma migrate deploy
```
