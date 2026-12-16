# ASA-KITA-

Frontend web application untuk platform **ASA KITA** (*Aksi Sosial dan Kemanusiaan Kita*) — dibangun dengan React, TypeScript, Vite, dan Tailwind CSS.

## Fitur Utama

- **Fase 0 (Onboarding, Auth & Publik):** Splash, onboarding prinsip *Sitr*, registrasi + OTP + KYC, login RBAC, serta dasbor transparansi publik.
- **Fase 1 (Sisi Penerima / 3P):** Katalog kebutuhan, pengajuan bantuan, pelacakan status pengiriman, konfirmasi penerimaan, kanal banding, dan profil UU PDP.
- **Fase 2 (Sisi Donatur / 4D):** Form hibah barang & makanan, metode penyaluran, daftar matching (anonimitas *Sitr*), serta bukti pengiriman.
- **Fase 3 (Admin Kurator `/admin`):** Ringkasan KPI, verifikasi akun & KYC, kurasi & Skor S, matching & bukti 2 sisi, banding & UU PDP, serta audit log.

## Cara Menjalankan

```bash
npm install --legacy-peer-deps
npm run dev
```

Aplikasi berjalan di `http://localhost:5173/` (halaman admin di `http://localhost:5173/admin`).

## Koneksi Backend

Secara default, [vite.config.ts](vite.config.ts) mem-proxy `/api` dan `/docs` ke `http://localhost:3000` (dapat diubah lewat environment variable `VITE_API_PROXY_TARGET` atau `VITE_API_BASE_URL`).
