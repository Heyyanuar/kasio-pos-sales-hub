import { useState, type FormEvent } from 'react';
import { KeyRound, Plus, RotateCcw, Save, Settings, ShieldCheck, Trash2, Users } from 'lucide-react';
import type { AppSettings, MessageTemplate, TeamMember, TeamRole } from '../types';
import { ROLE_META } from '../utils/helpers';

interface SettingsViewProps {
  team: TeamMember[];
  templates: MessageTemplate[];
  settings: AppSettings;
  serverProtected: boolean;
  hasServerSerperKey: boolean;
  onAddMember: (member: TeamMember) => void;
  onRemoveMember: (id: string) => void;
  onAddTemplate: (tpl: MessageTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onSaveSettings: (settings: AppSettings) => void;
  onResetDemo: () => void;
}

export function SettingsView({
  team,
  templates,
  settings,
  serverProtected,
  hasServerSerperKey,
  onAddMember,
  onRemoveMember,
  onAddTemplate,
  onDeleteTemplate,
  onSaveSettings,
  onResetDemo,
}: SettingsViewProps) {
  const [googleKey, setGoogleKey] = useState(settings.googlePlacesApiKey);
  const [serperKey, setSerperKey] = useState(settings.serperApiKey);
  const [defaultMrr, setDefaultMrr] = useState(String(settings.defaultMrr));
  const [savedNotice, setSavedNotice] = useState(false);

  // New Member state
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<TeamRole>('outreach');

  // New Template state
  const [tplTitle, setTplTitle] = useState('');
  const [tplChannel, setTplChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [tplBody, setTplBody] = useState('');

  const handleSaveApi = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      googlePlacesApiKey: googleKey.trim(),
      serperApiKey: serperKey.trim(),
      defaultMrr: Number(defaultMrr) || 299000,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleCreateMember = (e: FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberEmail.trim()) return;
    const initials = memberName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    onAddMember({
      id: `tm-${Date.now()}`,
      name: memberName.trim(),
      email: memberEmail.trim(),
      role: memberRole,
      phone: '',
      initials: initials || 'TM',
    });
    setMemberName('');
    setMemberEmail('');
  };

  const handleCreateTemplate = (e: FormEvent) => {
    e.preventDefault();
    if (!tplTitle.trim() || !tplBody.trim()) return;
    onAddTemplate({
      id: `tpl-${Date.now()}`,
      title: tplTitle.trim(),
      channel: tplChannel,
      subject: tplChannel === 'email' ? 'Penawaran Kasio POS untuk {nama_usaha}' : undefined,
      body: tplBody.trim(),
    });
    setTplTitle('');
    setTplBody('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="h-5 w-5 text-blue-600" />
            Tim & Pengaturan Sistem
          </h2>
          <p className="text-sm text-slate-500">
            Atur API Key Live Crawler (Google Maps / Serper), anggota Tim 1–4, dan template pesan outreach.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Kosongkan Semua Leads
        </button>
      </div>

      {/* API Keys */}
      <form
        onSubmit={handleSaveApi}
        className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">Konfigurasi Live Crawler API & Keamanan</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                hasServerSerperKey
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {hasServerSerperKey ? 'SERPER_API_KEY Aman di Server' : 'SERPER_API_KEY Belum di Server Secret'}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                serverProtected
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {serverProtected ? 'Proteksi Kode Akses Aktif' : 'Kode Akses Belum Aktif'}
            </span>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Masukkan salah satu API Key di bawah (atau simpan sebagai Cloudflare Worker Secret) untuk mengaktifkan crawling data real-time dari Google Maps, Instagram, dan Direktori Kuliner.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="set-google-key" className="block text-xs font-semibold text-slate-700 mb-1">
              Google Places API Key (New)
            </label>
            <input
              id="set-google-key"
              type="password"
              value={googleKey}
              onChange={(e) => setGoogleKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="set-serper-key" className="block text-xs font-semibold text-slate-700 mb-1">
              Serper.dev API Key (Maps + IG + GoFood)
            </label>
            <input
              id="set-serper-key"
              type="password"
              value={serperKey}
              onChange={(e) => setSerperKey(e.target.value)}
              placeholder="serper_api_key..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="set-default-mrr" className="block text-xs font-semibold text-slate-700 mb-1">
              Default Estimasi MRR (Rp/bulan)
            </label>
            <input
              id="set-default-mrr"
              type="number"
              value={defaultMrr}
              onChange={(e) => setDefaultMrr(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Simpan Pengaturan
          </button>
          {savedNotice && (
            <span className="text-xs font-semibold text-emerald-700">Pengaturan tersimpan!</span>
          )}
        </div>
      </form>

      {/* Team Management */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">Anggota Tim Sales & Marketing</h3>
          </div>

          <div className="space-y-2.5">
            {team.map((member) => {
              const meta = ROLE_META[member.role];
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                      {member.initials}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{member.name}</p>
                      <p className="text-xs text-slate-500">{member.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                      {meta.teamLabel}
                    </span>
                    {member.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => onRemoveMember(member.id)}
                        aria-label={`Hapus ${member.name}`}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleCreateMember} className="pt-3 border-t border-slate-100 space-y-3">
            <p className="text-xs font-bold text-slate-700">Tambah Anggota Baru</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Nama lengkap"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
              <input
                type="email"
                required
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="email@kasiopos.id"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as TeamRole)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
              >
                <option value="lead_gen">Tim 1 — Lead Generation / Crawler</option>
                <option value="outreach">Tim 2 — SDR / Outreach & Follow-Up</option>
                <option value="closer">Tim 3 — Sales Closer / Demo</option>
                <option value="onboarding">Tim 4 — Onboarding & Implementation</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
            </div>
          </form>
        </div>

        {/* Templates */}
        <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">Template Pesan Outreach</h3>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{tpl.title}</span>
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-700">
                      {tpl.channel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{tpl.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteTemplate(tpl.id)}
                  aria-label={`Hapus template ${tpl.title}`}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateTemplate} className="pt-3 border-t border-slate-100 space-y-2.5">
            <p className="text-xs font-bold text-slate-700">
              Buat Template Baru (variabel: <code>{'{nama_usaha}'}</code>, <code>{'{kota}'}</code>,{' '}
              <code>{'{kategori}'}</code>, <code>{'{pic_sales}'}</code>)
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={tplTitle}
                onChange={(e) => setTplTitle(e.target.value)}
                placeholder="Judul template..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
              <select
                value={tplChannel}
                onChange={(e) => setTplChannel(e.target.value as 'whatsapp' | 'email')}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={tplBody}
              onChange={(e) => setTplBody(e.target.value)}
              placeholder="Halo Kak tim {nama_usaha}..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Simpan Template
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
