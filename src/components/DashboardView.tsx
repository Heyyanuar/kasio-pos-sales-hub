import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Flame,
  MessageCircle,
  Radar,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { ActiveTab, Lead, TeamMember } from '../types';
import { formatRupiah, ROLE_META, STAGE_META } from '../utils/helpers';

interface DashboardViewProps {
  leads: Lead[];
  team: TeamMember[];
  onNavigate: (tab: ActiveTab) => void;
  onSelectLead: (lead: Lead) => void;
}

export function DashboardView({ leads, team, onNavigate, onSelectLead }: DashboardViewProps) {
  const totalLeads = leads.length;
  const hotLeads = leads.filter((l) => l.leadScore >= 80 && l.stage !== 'won' && l.stage !== 'lost').length;
  const demoAndProposal = leads.filter((l) => l.stage === 'demo' || l.stage === 'proposal').length;
  const wonLeads = leads.filter((l) => l.stage === 'won');
  const totalWonMrr = wonLeads.reduce((acc, l) => acc + l.estimatedMrr, 0);
  const pipelineMrr = leads
    .filter((l) => l.stage !== 'won' && l.stage !== 'lost')
    .reduce((acc, l) => acc + l.estimatedMrr, 0);

  const funnelStages = [
    { key: 'new', label: 'New Leads', count: leads.filter((l) => l.stage === 'new').length, color: 'bg-blue-600' },
    {
      key: 'contacted',
      label: 'Contacted & Follow Up',
      count: leads.filter((l) => l.stage === 'contacted' || l.stage === 'follow_up').length,
      color: 'bg-sky-500',
    },
    {
      key: 'demo',
      label: 'Demo & Proposal',
      count: demoAndProposal,
      color: 'bg-indigo-600',
    },
    {
      key: 'won',
      label: 'Closed Won',
      count: wonLeads.length,
      color: 'bg-emerald-500',
    },
  ];

  const today = new Date().toISOString().slice(0, 10);
  const urgentLeads = leads
    .filter((l) => l.stage !== 'won' && l.stage !== 'lost' && l.nextFollowUp <= today)
    .sort((a, b) => b.leadScore - a.leadScore)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2557] via-[#1D4ED8] to-[#2563EB] p-6 text-white shadow-lg shadow-blue-900/15">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 right-24 h-36 w-36 rounded-full bg-sky-400/20 blur-2xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-blue-100 backdrop-blur-sm">
              <TrendingUp className="h-3.5 w-3.5" />
              Kasio POS Growth Engine
            </span>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight">
              Ringkasan Marketing & Sales Hari Ini
            </h2>
            <p className="mt-1 max-w-xl text-sm text-blue-100/90">
              Pantau hasil crawling UMKM/Resto/Cafe dari Tim 1, progres outreach WA & Email Tim 2, hingga closing & onboarding outlet baru.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('crawler')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm hover:bg-blue-50 transition-colors cursor-pointer"
            >
              <Radar className="h-4 w-4" />
              Cari Leads Baru
            </button>
            <button
              type="button"
              onClick={() => onNavigate('outreach')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-500/30 border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500/45 transition-colors cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              Mulai Follow-Up
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Leads
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{totalLeads}</p>
          <p className="mt-1 text-xs text-slate-500">
            Potensi pipeline: <span className="font-semibold text-blue-700">{formatRupiah(pipelineMrr)}/bln</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Hot Leads (Skor ≥ 80)
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Flame className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{hotLeads}</p>
          <p className="mt-1 text-xs text-slate-500">Kontak lengkap (WA/Email/IG) siap dihubungi</p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Demo & Proposal
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarClock className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{demoAndProposal}</p>
          <p className="mt-1 text-xs text-slate-500">Prospek aktif di tangan Tim 3 (Closer)</p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Closed Won (MRR)
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-emerald-700">{formatRupiah(totalWonMrr)}</p>
          <p className="mt-1 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{wonLeads.length} outlet</span> aktif berlangganan
          </p>
        </div>
      </div>

      {/* Funnel + Agenda */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Funnel */}
        <div className="lg:col-span-3 rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Conversion Funnel Kasio POS</h3>
              <p className="text-xs text-slate-500">Distribusi prospek dari pencarian hingga closing</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pipeline')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
            >
              Lihat Pipeline <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {funnelStages.map((item) => {
              const pct = totalLeads > 0 ? Math.round((item.count / totalLeads) * 100) : 0;
              return (
                <div key={item.key}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="font-bold text-slate-900">
                      {item.count}{' '}
                      <span className="text-xs font-normal text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-500`}
                      style={{ width: `${Math.max(pct, item.count > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Team Workload */}
          <div className="mt-7 pt-5 border-t border-slate-100">
            <h4 className="text-sm font-bold text-slate-900 mb-3">Struktur & Beban Kerja Tim</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {team
                .filter((m) => m.role !== 'admin')
                .map((member) => {
                  const assignedCount = leads.filter((l) => l.assignedTo === member.id).length;
                  const meta = ROLE_META[member.role];
                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                          {member.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{member.name}</p>
                          <p className="truncate text-[11px] text-slate-500">
                            {meta.teamLabel} • {meta.label}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-blue-700 border border-blue-100">
                        {assignedCount} leads
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Today's Agenda */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Prioritas Follow-Up Hari Ini</h3>
              <p className="text-xs text-slate-500">Leads jatuh tempo dengan skor tertinggi</p>
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
              {urgentLeads.length} tugas
            </span>
          </div>

          {urgentLeads.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-slate-400">
              <CheckCircle2 className="h-10 w-10 text-emerald-400 mb-2" />
              <p className="text-sm font-semibold text-slate-600">Semua follow-up hari ini beres!</p>
              <p className="text-xs mt-1">Lanjut cari leads baru di Lead Crawler Studio.</p>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {urgentLeads.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => onSelectLead(lead)}
                  className="w-full text-left rounded-xl border border-slate-200/80 p-3.5 hover:border-blue-300 hover:bg-blue-50/30 transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{lead.businessName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {lead.category} • {lead.city}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STAGE_META[lead.stage].badgeClass}`}>
                      {STAGE_META[lead.stage].label}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-700">Skor {lead.leadScore}/100</span>
                    <span className="text-slate-500">{lead.phone || 'Belum ada no. telp'}</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('outreach')}
            className="mt-4 w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            Buka Outreach Hub (Tim 2)
          </button>
        </div>
      </div>
    </div>
  );
}
