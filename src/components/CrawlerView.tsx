import { useState, type ChangeEvent } from 'react';
import {
  Check,
  Globe,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Plus,
  Radar,
  Sparkles,
  Star,
  Store,
  Upload,
} from 'lucide-react';
import type { AppSettings, CrawledResult, Lead } from '../types';
import { DEFAULT_ONBOARDING } from '../data/seedData';
import { calculateScore, isDuplicateLead, normalizeWa } from '../utils/helpers';

interface CrawlerViewProps {
  existingLeads: Lead[];
  settings: AppSettings;
  accessCode: string;
  onSaveLeads: (newLeads: Lead[]) => void;
  onOpenManualModal: () => void;
}

const PRESET_KEYWORDS = ['Coffee Shop', 'Restoran', 'Bakery & Pastry', 'Kedai Kopi', 'Warung Makan', 'Dessert Cafe'];
const PRESET_CITIES = ['Jakarta Selatan', 'Bandung', 'Surabaya', 'Yogyakarta', 'Denpasar', 'Semarang', 'Medan', 'Makassar'];

export function CrawlerView({
  existingLeads,
  settings,
  accessCode,
  onSaveLeads,
  onOpenManualModal,
}: CrawlerViewProps) {
  const [query, setQuery] = useState('Coffee Shop');
  const [city, setCity] = useState('Surabaya');
  const [source, setSource] = useState<'google_maps' | 'instagram' | 'delivery_dir'>('google_maps');
  const [limit, setLimit] = useState<number>(50);
  const [enrichWebsite, setEnrichWebsite] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);
  const [results, setResults] = useState<CrawledResult[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleCrawl = async () => {
    setIsLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/crawl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessCode ? { 'X-Kasio-Access-Code': accessCode } : {}),
        },
        body: JSON.stringify({
          query,
          city,
          source,
          limit,
          googleApiKey: settings.googlePlacesApiKey,
          serperApiKey: settings.serperApiKey,
          enrichWebsite,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        mode?: string;
        message?: string;
        error?: string;
        results?: CrawledResult[];
      };

      if (!data.ok || !data.results) {
        setStatusMsg({ type: 'error', text: data.error || 'Gagal menjalankan crawler.' });
        return;
      }

      setResults(data.results);
      const nonDupIds = data.results
        .filter((r) => !isDuplicateLead(existingLeads, r))
        .map((r) => r.id);
      setSelectedIds(nonDupIds);

      setStatusMsg({
        type: 'success',
        text: `Live Crawling (${data.mode}) berhasil menemukan ${data.results.length} leads!`,
      });
    } catch {
      setStatusMsg({
        type: 'error',
        text: 'Tidak bisa terhubung ke Worker /api/crawl. Pastikan server dev/Cloudflare aktif.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleSaveSelected = () => {
    const today = new Date().toISOString().slice(0, 10);
    const toImport = results.filter((r) => selectedIds.includes(r.id) && !isDuplicateLead(existingLeads, r));

    if (toImport.length === 0) {
      setStatusMsg({ type: 'error', text: 'Pilih minimal 1 lead baru (bukan duplikat) untuk disimpan.' });
      return;
    }

    const mapped: Lead[] = toImport.map((r) => ({
      id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      businessName: r.businessName,
      category: r.category,
      city: r.city,
      address: r.address,
      phone: r.phone,
      whatsapp: r.whatsapp || normalizeWa(r.phone),
      email: r.email,
      instagram: r.instagram,
      website: r.website,
      source: r.source,
      rating: r.rating,
      reviewCount: r.reviewCount,
      leadScore: r.leadScore,
      stage: 'new',
      estimatedMrr: settings.defaultMrr,
      assignedTo: 'tm-admin',
      nextFollowUp: today,
      notes: r.hasPosHint ? `Catatan Crawler: ${r.hasPosHint}` : `Hasil crawling ${r.source} (${query} - ${city})`,
      activities: [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          actorName: 'Tim 1 (Crawler)',
          channel: 'note',
          summary: `Lead masuk otomatis dari ${r.source.replace('_', ' ')} (Skor ${r.leadScore}).`,
          createdAt: new Date().toLocaleString('id-ID'),
        },
      ],
      onboarding: { ...DEFAULT_ONBOARDING },
      createdAt: today,
    }));

    onSaveLeads(mapped);
    setSelectedIds([]);
    setStatusMsg({
      type: 'success',
      text: `${mapped.length} leads berhasil disimpan ke Database dan otomatis diteruskan ke Tim 2 (Outreach)!`,
    });
  };

  const handleCsvUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        setStatusMsg({ type: 'error', text: 'File CSV kosong atau tidak memiliki baris data.' });
        return;
      }

      const today = new Date().toISOString().slice(0, 10);
      const imported: Lead[] = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        const businessName = cols[0];
        if (!businessName) continue;

        const phone = cols[3] || '';
        const whatsapp = normalizeWa(phone);
        const email = cols[4] || '';
        const instagram = cols[5] || '';
        if (isDuplicateLead([...existingLeads, ...imported], { businessName, phone, whatsapp })) {
          continue;
        }

        imported.push({
          id: `csv-${Date.now()}-${i}`,
          businessName,
          category: cols[1] || 'UMKM Kuliner',
          city: cols[2] || 'Indonesia',
          address: cols[2] || '',
          phone,
          whatsapp,
          email,
          instagram,
          website: '',
          source: 'csv',
          rating: 4.5,
          reviewCount: 20,
          leadScore: calculateScore({ whatsapp, email, instagram, rating: 4.5, reviewCount: 20 }),
          stage: 'new',
          estimatedMrr: settings.defaultMrr,
          assignedTo: 'tm-admin',
          nextFollowUp: today,
          notes: 'Diimpor dari file CSV.',
          activities: [],
          onboarding: { ...DEFAULT_ONBOARDING },
          createdAt: today,
        });
      }

      if (imported.length > 0) {
        onSaveLeads(imported);
        setStatusMsg({
          type: 'success',
          text: `${imported.length} leads baru berhasil diimpor dari CSV (duplikat otomatis dilewati).`,
        });
      } else {
        setStatusMsg({ type: 'error', text: 'Tidak ada lead baru yang valid (semua duplikat atau kosong).' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header + Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Radar className="h-5 w-5 text-blue-600" />
            Lead Crawler Studio (Tim 1)
          </h2>
          <p className="text-sm text-slate-500">
            Cari prospek UMKM, Restoran, & Cafe secara otomatis dari Google Maps, Instagram, dan Direktori Kuliner.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="h-4 w-4 text-blue-600" />
            Import CSV
            <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
          </label>
          <button
            type="button"
            onClick={onOpenManualModal}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Input Manual
          </button>
        </div>
      </div>

      {/* Crawler Form Card */}
      <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-5">
        {/* Source Selector */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              id: 'google_maps' as const,
              title: 'Google Maps',
              desc: 'Nama, alamat, WA, rating & review',
              icon: MapPin,
            },
            {
              id: 'instagram' as const,
              title: 'Instagram / TikTok',
              desc: 'Cafe & resto modern aktif medsos',
              icon: Instagram,
            },
            {
              id: 'delivery_dir' as const,
              title: 'GoFood / Direktori',
              desc: 'Resto aktif order delivery online',
              icon: Store,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = source === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSource(item.id)}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/15'
                    : 'border-slate-200 hover:border-blue-300 bg-white'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="crawl-query" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kata Kunci Usaha
            </label>
            <input
              id="crawl-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: Coffee Shop, Restoran Padang, Bakery..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_KEYWORDS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setQuery(kw)}
                  className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-blue-100 hover:text-blue-700 cursor-pointer"
                >
                  {kw}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="crawl-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kota / Area Target
            </label>
            <input
              id="crawl-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Contoh: Bandung, Jakarta Selatan..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_CITIES.slice(0, 5).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCity(c)}
                  className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-blue-100 hover:text-blue-700 cursor-pointer"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3 flex flex-col justify-between gap-2">
            <div>
              <label htmlFor="crawl-limit" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Jumlah Leads
              </label>
              <select
                id="crawl-limit"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:border-blue-500 focus:outline-none"
              >
                <option value={20}>20 Leads (1 kredit)</option>
                <option value={40}>40 Leads (2 kredit)</option>
                <option value={50}>50 Leads (3 kredit)</option>
                <option value={60}>60 Leads (3 kredit)</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={enrichWebsite}
                onChange={(e) => setEnrichWebsite(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Auto-Enrich Email & IG</span>
            </label>

            <button
              type="button"
              onClick={handleCrawl}
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sedang Crawling...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Mulai Crawl Leads
                </>
              )}
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-medium ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : statusMsg.type === 'error'
                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                  : 'bg-blue-50 text-blue-800 border border-blue-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}
      </div>

      {/* Results List */}
      {results.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Hasil Crawling ({results.length} prospek ditemukan)
              </h3>
              <p className="text-xs text-slate-500">
                Sistem otomatis mendeteksi duplikat agar tidak bentrok dengan database existing.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveSelected}
              disabled={selectedIds.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Simpan {selectedIds.length} Lead Terpilih
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {results.map((item) => {
              const dup = isDuplicateLead(existingLeads, item);
              const checked = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between transition-colors ${
                    dup ? 'bg-slate-50/70 opacity-65' : checked ? 'bg-blue-50/30' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      disabled={dup}
                      checked={checked && !dup}
                      onChange={() => toggleSelect(item.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">{item.businessName}</p>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {item.category}
                        </span>
                        {dup ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Sudah di Database
                          </span>
                        ) : (
                          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                            Skor {item.leadScore}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{item.address}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        {item.rating > 0 && (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {item.rating} ({item.reviewCount})
                          </span>
                        )}
                        {item.phone && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <MessageCircle className="h-3.5 w-3.5" />
                            {item.phone}
                          </span>
                        )}
                        {item.email && (
                          <span className="inline-flex items-center gap-1 text-blue-700">
                            <Mail className="h-3.5 w-3.5" />
                            {item.email}
                          </span>
                        )}
                        {item.instagram && (
                          <span className="inline-flex items-center gap-1 text-pink-600">
                            <Instagram className="h-3.5 w-3.5" />
                            {item.instagram}
                          </span>
                        )}
                        {item.website && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Globe className="h-3.5 w-3.5" />
                            Website
                          </span>
                        )}
                      </div>
                      {item.hasPosHint && (
                        <p className="mt-1.5 text-[11px] font-medium text-blue-700 bg-blue-50 inline-block px-2 py-0.5 rounded">
                          Insight: {item.hasPosHint}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
