import { useMemo, useState } from 'react';
import {
  Download,
  Instagram,
  Mail,
  MessageCircle,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import type { Lead, LeadSource, LeadStage, TeamMember } from '../types';
import {
  exportLeadsToCsv,
  formatRupiah,
  SOURCE_LABELS,
  STAGE_META,
  STAGE_ORDER,
} from '../utils/helpers';

interface LeadsTableViewProps {
  leads: Lead[];
  team: TeamMember[];
  onSelectLead: (lead: Lead) => void;
  onOpenManualModal: () => void;
}

export function LeadsTableView({
  leads,
  team,
  onSelectLead,
  onOpenManualModal,
}: LeadsTableViewProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<LeadStage | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<LeadSource | 'all'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      const matchSearch =
        !q ||
        l.businessName.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.email.toLowerCase().includes(q);
      const matchStage = stageFilter === 'all' || l.stage === stageFilter;
      const matchSource = sourceFilter === 'all' || l.source === sourceFilter;
      return matchSearch && matchStage && matchSource;
    });
  }, [leads, search, stageFilter, sourceFilter]);

  const getMemberName = (id: string) => team.find((m) => m.id === id)?.name || 'Unassigned';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Database Leads Kasio POS</h2>
          <p className="text-sm text-slate-500">
            Menampilkan {filtered.length} dari {leads.length} total prospek UMKM, resto, dan cafe.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportLeadsToCsv(filtered)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-4 w-4 text-blue-600" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onOpenManualModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-6 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama resto, kota, kategori, nomor WA, atau email..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="md:col-span-3">
          <select
            aria-label="Filter tahap pipeline"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as LeadStage | 'all')}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Semua Tahap Pipeline</option>
            {STAGE_ORDER.map((s) => (
              <option key={s} value={s}>
                {STAGE_META[s].label}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            aria-label="Filter sumber lead"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as LeadSource | 'all')}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Semua Sumber</option>
            {(Object.keys(SOURCE_LABELS) as LeadSource[]).map((src) => (
              <option key={src} value={src}>
                {SOURCE_LABELS[src]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Responsive Accessible Table */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="leads-table-caption"
          className="table-wrapper"
        >
          <table className="kasio-table text-sm">
            <caption id="leads-table-caption" className="sr-only">
              Daftar Database Leads Kasio POS
            </caption>
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3.5 text-left">Usaha & Lokasi</th>
                <th scope="col" className="px-4 py-3.5 text-left">Kontak Lengkap</th>
                <th scope="col" className="px-4 py-3.5 text-left">Skor & Rating</th>
                <th scope="col" className="px-4 py-3.5 text-left">Stage</th>
                <th scope="col" className="px-4 py-3.5 text-left">PIC & MRR</th>
                <th scope="col" className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((lead) => (
                <tr key={lead.id} className="transition-colors">
                  <th scope="row" className="px-4 py-3.5 font-normal">
                    <button
                      type="button"
                      onClick={() => onSelectLead(lead)}
                      className="text-left group cursor-pointer"
                    >
                      <p className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {lead.businessName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {lead.category} • {lead.city}
                      </p>
                      <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        {SOURCE_LABELS[lead.source]}
                      </span>
                    </button>
                  </th>

                  <td data-label="Kontak" className="px-4 py-3.5">
                    <div className="space-y-1 text-xs">
                      {lead.phone && (
                        <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{lead.phone}</span>
                        </div>
                      )}
                      {lead.email && (
                        <div className="flex items-center gap-1.5 text-blue-700">
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate max-w-[180px]">{lead.email}</span>
                        </div>
                      )}
                      {lead.instagram && (
                        <div className="flex items-center gap-1.5 text-pink-600">
                          <Instagram className="h-3.5 w-3.5 shrink-0" />
                          <span>{lead.instagram}</span>
                        </div>
                      )}
                    </div>
                  </td>

                  <td data-label="Skor" className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-bold ${
                          lead.leadScore >= 85
                            ? 'bg-emerald-50 text-emerald-700'
                            : lead.leadScore >= 65
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {lead.leadScore}/100
                      </span>
                      {lead.rating > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-xs text-slate-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {lead.rating}
                        </span>
                      )}
                    </div>
                  </td>

                  <td data-label="Stage" className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${STAGE_META[lead.stage].badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${STAGE_META[lead.stage].dotClass}`} />
                      {STAGE_META[lead.stage].label}
                    </span>
                  </td>

                  <td data-label="PIC & MRR" className="px-4 py-3.5">
                    <div className="text-xs">
                      <p className="font-semibold text-slate-800">{getMemberName(lead.assignedTo)}</p>
                      <p className="text-slate-500 mt-0.5">{formatRupiah(lead.estimatedMrr)}/bln</p>
                    </div>
                  </td>

                  <td data-label="Aksi" className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectLead(lead)}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
