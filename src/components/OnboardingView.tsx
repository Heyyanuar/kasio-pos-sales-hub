import { CheckCircle2, Circle, ClipboardCheck, Rocket } from 'lucide-react';
import type { Lead, OnboardingChecklist } from '../types';
import { formatRupiah } from '../utils/helpers';

interface OnboardingViewProps {
  leads: Lead[];
  onUpdateLead: (lead: Lead) => void;
}

const CHECKLIST_ITEMS: Array<{
  key: keyof OnboardingChecklist;
  title: string;
  desc: string;
}> = [
  {
    key: 'accountCreated',
    title: '1. Pembuatan Akun & Outlet',
    desc: 'Aktivasi lisensi Kasio POS & profil outlet cabang.',
  },
  {
    key: 'menuImported',
    title: '2. Input Daftar Menu & Harga',
    desc: 'Upload kategori menu, harga, pajak/service, dan foto produk.',
  },
  {
    key: 'hardwareSetup',
    title: '3. Setup Printer & QRIS',
    desc: 'Koneksi printer struk thermal, printer dapur, & metode bayar.',
  },
  {
    key: 'staffTrained',
    title: '4. Training Kasir & Owner',
    desc: 'Simulasi transaksi, split bill, tutup kasir, & baca laporan.',
  },
  {
    key: 'goLiveVerified',
    title: '5. Go-Live & Monitoring 7 Hari',
    desc: 'Outlet transaksi real-time lancar tanpa kendala.',
  },
];

export function OnboardingView({ leads, onUpdateLead }: OnboardingViewProps) {
  const wonLeads = leads.filter((l) => l.stage === 'won');

  const toggleItem = (lead: Lead, key: keyof OnboardingChecklist) => {
    const updated: Lead = {
      ...lead,
      onboarding: {
        ...lead.onboarding,
        [key]: !lead.onboarding[key],
      },
    };
    onUpdateLead(updated);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-blue-600" />
          Onboarding & Implementation Tracker (Tim 4)
        </h2>
        <p className="text-sm text-slate-500">
          Pastikan setiap UMKM, resto, dan cafe yang sudah Closing berhasil Go-Live menggunakan Kasio POS dengan lancar.
        </p>
      </div>

      {wonLeads.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center border border-slate-200">
          <Rocket className="h-12 w-12 text-blue-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Belum Ada Klien Closed Won</h3>
          <p className="text-sm text-slate-500 mt-1">
            Pindahkan prospek ke tahap <strong>Closed Won</strong> di Sales Pipeline agar muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {wonLeads.map((lead) => {
            const doneCount = CHECKLIST_ITEMS.filter((i) => lead.onboarding[i.key]).length;
            const pct = Math.round((doneCount / CHECKLIST_ITEMS.length) * 100);

            return (
              <div
                key={lead.id}
                className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{lead.businessName}</h3>
                      {pct === 100 && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          Go-Live!
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lead.category} • {lead.city} • {formatRupiah(lead.estimatedMrr)}/bln
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-blue-700">{pct}%</span>
                </div>

                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      pct === 100 ? 'bg-emerald-500' : 'bg-blue-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="space-y-2">
                  {CHECKLIST_ITEMS.map((item) => {
                    const checked = lead.onboarding[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleItem(lead, item.key)}
                        className={`w-full flex items-start gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          checked
                            ? 'border-emerald-200 bg-emerald-50/50'
                            : 'border-slate-200 bg-white hover:border-blue-300'
                        }`}
                      >
                        {checked ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-300 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              checked ? 'text-emerald-900 line-through' : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
