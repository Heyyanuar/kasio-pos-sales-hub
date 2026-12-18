import type { Lead, MessageTemplate, TeamMember } from '../types';

export const DEFAULT_ONBOARDING = {
  accountCreated: false,
  menuImported: false,
  hardwareSetup: false,
  staffTrained: false,
  goLiveVerified: false,
};

export const SEED_TEAM: TeamMember[] = [
  {
    id: 'tm-admin',
    name: 'Yanuar Pratama',
    email: 'yanuar@kasiopos.id',
    role: 'admin',
    phone: '',
    initials: 'YP',
  },
];

export const SEED_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tpl-wa-intro',
    title: 'WA Perkenalan Awal (Cafe & Resto)',
    channel: 'whatsapp',
    body: 'Halo Kak tim {nama_usaha} di {kota} 👋\n\nSaya {pic_sales} dari *Kasio POS* — sistem kasir modern khusus {kategori}.\n\nKami lihat {nama_usaha} lagi ramai banget! Apakah saat ini pencatatan kasir, stok bahan baku, dan laporan harian sudah pakai aplikasi POS atau masih manual?\n\nKalau berkenan, saya bisa kirimkan video demo singkat 1 menit atau jadwalkan demo gratis 15 menit biar lihat kecocokannya. Terima kasih Kak 🙏',
  },
  {
    id: 'tpl-wa-followup',
    title: 'WA Follow-Up H+2 (Soft Reminder)',
    channel: 'whatsapp',
    body: 'Halo Kak tim {nama_usaha} 😊\n\nIzin follow up pesan saya sebelumnya terkait *Kasio POS*. Bulan ini kami sedang ada promo gratis setup menu & training kasir untuk UMKM F&B di area {kota}.\n\nApakah minggu ini ada waktu luang 15 menit untuk demo online/offline? Boleh kabari jam yang paling nyaman ya Kak 🙏',
  },
  {
    id: 'tpl-wa-demo',
    title: 'WA Konfirmasi Jadwal Demo',
    channel: 'whatsapp',
    body: 'Halo Kak tim {nama_usaha}!\n\nTerima kasih sudah menjadwalkan sesi demo *Kasio POS*. Tim Sales Closer kami siap membantu menampilkan fitur kasir cepat, split bill, printer dapur, dan laporan laba rugi real-time.\n\nJika ada kendala atau pertanyaan sebelum sesi demo, silakan balas pesan ini ya Kak 👍',
  },
  {
    id: 'tpl-email-proposal',
    title: 'Email Penawaran Resmi Kasio POS',
    channel: 'email',
    subject: 'Penawaran Sistem Kasir Modern Kasio POS untuk {nama_usaha}',
    body: 'Yth. Manajemen {nama_usaha},\n\nPerkenalkan saya {pic_sales} dari tim Sales Kasio POS. Kami membantu ratusan bisnis {kategori} di {kota} dan seluruh Indonesia mempercepat transaksi kasir, memantau stok bahan baku secara otomatis, serta menerima laporan omzet real-time langsung dari HP.\n\nKeunggulan Kasio POS untuk {nama_usaha}:\n1. Transaksi kasir cepat (offline & online mode)\n2. Integrasi QRIS, printer struk & kitchen display\n3. Manajemen resep & stok bahan baku otomatis\n4. Gratis bantuan input menu & training kasir\n\nKami sangat antusias untuk menjadwalkan demo singkat selama 15 menit bersama tim {nama_usaha}. Silakan balas email ini atau hubungi kami via WhatsApp.\n\nSalam hangat,\n{pic_sales}\nKasio POS Sales Team',
  },
];

export const SEED_LEADS: Lead[] = [];
