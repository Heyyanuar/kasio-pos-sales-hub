# Kasio POS — Sales & Lead Generation Hub

Aplikasi web **Marketing & Sales Command Center** khusus untuk **Kasio POS** (target UMKM, Restoran, & Cafe), siap di-push ke GitHub dan di-deploy ke **Cloudflare Workers**.

## Fitur Utama (MVP Full Featured)
- **Dashboard Overview:** KPI Total Leads, Hot Leads (Skor ≥ 80), Demo & Proposal, Closed Won MRR, Conversion Funnel, dan agenda follow-up harian.
- **Tim 1 — Lead Crawler Studio:** Crawling prospek dari **Google Maps**, **Instagram/TikTok**, dan **GoFood/Direktori Kuliner** melalui Cloudflare Worker (`/api/crawl`), dilengkapi **Auto-Enrich Website** (email, WA, IG), **Auto Lead Scoring**, **Anti-Duplikat**, **Import CSV**, dan **Input Manual**.
- **Database Leads:** Pencarian cepat, filter stage & sumber, tabel responsif, dan **Export CSV**.
- **Tim 2 — Outreach & Follow-Up Hub:** Template pesan dinamis WhatsApp & Email (`{nama_usaha}`, `{kota}`, `{kategori}`, `{pic_sales}`), tombol 1-klik kirim WhatsApp / Email, catat aktivitas otomatis, dan tombol **Booking Demo** ke Tim 3.
- **Tim 3 — Sales Pipeline Kanban:** Drag-and-drop status (`New Lead` → `Contacted` → `Follow Up` → `Demo Scheduled` → `Proposal` → `Closed Won` / `Lost`).
- **Tim 4 — Onboarding Tracker:** Checklist implementasi Kasio POS (Akun, Input Menu, Setup Printer/QRIS, Training Kasir, Go-Live 7 Hari).
- **Tim & Pengaturan:** Kelola anggota tim, template pesan, dan API Key Live Crawler (Google Places API / Serper.dev).

## Menjalankan di Lokal
```bash
npm install
npm run dev
```

## Push ke GitHub & Deploy ke Cloudflare Workers
1. Inisialisasi Git & push ke repositori GitHub Anda:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Kasio POS Sales Hub MVP"
   git branch -M main
   git remote add origin https://github.com/USERNAME/kasio-pos-sales-hub.git
   git push -u origin main
   ```
2. **Deploy Otomatis dari GitHub di Cloudflare Dashboard:**
   - Buka **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**.
   - Pilih repositori GitHub Anda.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. *(Opsional)* Untuk mengaktifkan Live Crawling tanpa memasukkan API Key di browser, tambahkan Environment Variable / Secret di Cloudflare Worker:
   - `GOOGLE_PLACES_API_KEY` dan/atau `SERPER_API_KEY`.
4. *(Opsional)* Siap upgrade ke **Cloudflare D1**: file `schema.sql` sudah tersedia di root proyek.
