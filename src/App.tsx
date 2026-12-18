import { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  Database,
  Kanban,
  LayoutDashboard,
  Lock,
  Menu,
  Radar,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { ActiveTab, AppSettings, Lead, LeadStage, MessageTemplate, TeamMember } from './types';
import { SEED_LEADS, SEED_TEAM, SEED_TEMPLATES } from './data/seedData';
import { ROLE_META } from './utils/helpers';
import { DashboardView } from './components/DashboardView';
import { CrawlerView } from './components/CrawlerView';
import { LeadsTableView } from './components/LeadsTableView';
import { OutreachView } from './components/OutreachView';
import { PipelineView } from './components/PipelineView';
import { OnboardingView } from './components/OnboardingView';
import { SettingsView } from './components/SettingsView';
import { LeadDetailModal } from './components/LeadDetailModal';
import { AddLeadModal } from './components/AddLeadModal';

const STORAGE_KEYS = {
  leads: 'kasio_sales_leads_v2',
  team: 'kasio_sales_team_v2',
  templates: 'kasio_sales_templates_v2',
  settings: 'kasio_sales_settings_v2',
};

const DEFAULT_SETTINGS: AppSettings = {
  googlePlacesApiKey: '',
  serperApiKey: '',
  defaultMrr: 299000,
  activeUserId: 'tm-admin',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [leads, setLeads] = useState<Lead[]>(() => loadFromStorage(STORAGE_KEYS.leads, SEED_LEADS));
  const [team, setTeam] = useState<TeamMember[]>(() => loadFromStorage(STORAGE_KEYS.team, SEED_TEAM));
  const [templates, setTemplates] = useState<MessageTemplate[]>(() =>
    loadFromStorage(STORAGE_KEYS.templates, SEED_TEMPLATES),
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadFromStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  );

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Server security status (Cloudflare Worker Secrets)
  const [serverStatus, setServerStatus] = useState({
    checked: false,
    protected: false,
    hasServerSerperKey: false,
    hasServerGoogleKey: false,
  });
  const [accessCode, setAccessCode] = useState<string>(
    () => sessionStorage.getItem('kasio_access_code') || '',
  );
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then(async (data: { protected?: boolean; hasServerSerperKey?: boolean; hasServerGoogleKey?: boolean }) => {
        const isProtected = Boolean(data.protected);
        setServerStatus({
          checked: true,
          protected: isProtected,
          hasServerSerperKey: Boolean(data.hasServerSerperKey),
          hasServerGoogleKey: Boolean(data.hasServerGoogleKey),
        });
        if (!isProtected) {
          setUnlocked(true);
          return;
        }
        const saved = sessionStorage.getItem('kasio_access_code') || '';
        if (saved) {
          const vRes = await fetch('/api/auth/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessCode: saved }),
          });
          if (vRes.ok) {
            setAccessCode(saved);
            setUnlocked(true);
          } else {
            sessionStorage.removeItem('kasio_access_code');
          }
        }
      })
      .catch(() => {
        setServerStatus({ checked: true, protected: false, hasServerSerperKey: false, hasServerGoogleKey: false });
        setUnlocked(true);
      });
  }, []);

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingPin(true);
    setPinError('');
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode: pinInput.trim() }),
      });
      if (res.ok) {
        const clean = pinInput.trim();
        sessionStorage.setItem('kasio_access_code', clean);
        setAccessCode(clean);
        setUnlocked(true);
      } else {
        setPinError('Kode akses salah. Hubungi Admin Kasio POS.');
      }
    } catch {
      setPinError('Gagal memverifikasi kode akses.');
    } finally {
      setVerifyingPin(false);
    }
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.leads, JSON.stringify(leads));
  }, [leads]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.team, JSON.stringify(team));
  }, [team]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.templates, JSON.stringify(templates));
  }, [templates]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  const activeUser = team.find((m) => m.id === settings.activeUserId) || team[0];
  const selectedLead = leads.find((l) => l.id === selectedLeadId) || null;

  const handleSaveNewLeads = (newLeads: Lead[]) => {
    setLeads((prev) => [...newLeads, ...prev]);
  };

  const handleUpdateLead = (updated: Lead) => {
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleDeleteLead = (id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));
  };

  const handleMoveStage = (leadId: string, newStage: LeadStage) => {
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        const nextAssignee =
          newStage === 'demo' || newStage === 'proposal'
            ? 'tm-3'
            : newStage === 'won'
              ? 'tm-4'
              : l.assignedTo;
        return {
          ...l,
          stage: newStage,
          assignedTo: nextAssignee,
        };
      }),
    );
  };

  const handleResetDemo = () => {
    setLeads([]);
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    teamTag?: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'crawler', label: 'Lead Crawler', teamTag: 'Tim 1', icon: Radar },
    { id: 'leads', label: 'Database Leads', icon: Database, badge: leads.length },
    {
      id: 'outreach',
      label: 'Outreach Hub',
      teamTag: 'Tim 2',
      icon: Send,
      badge: leads.filter((l) => l.stage === 'new' || l.stage === 'contacted' || l.stage === 'follow_up').length,
    },
    {
      id: 'pipeline',
      label: 'Sales Pipeline',
      teamTag: 'Tim 3',
      icon: Kanban,
      badge: leads.filter((l) => l.stage === 'demo' || l.stage === 'proposal').length,
    },
    {
      id: 'onboarding',
      label: 'Onboarding',
      teamTag: 'Tim 4',
      icon: ClipboardCheck,
      badge: leads.filter((l) => l.stage === 'won').length,
    },
    { id: 'settings', label: 'Tim & Pengaturan', icon: Settings },
  ];

  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  if (serverStatus.checked && serverStatus.protected && !unlocked) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-gradient-to-br from-[#0B1528] via-[#0F2557] to-[#1D4ED8] p-4">
        <form
          onSubmit={handleVerifyPin}
          className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-2xl space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/30">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">Kasio POS Sales Hub</h1>
              <p className="text-xs text-slate-500">Akses Khusus Tim Internal</p>
            </div>
          </div>

          <div>
            <label htmlFor="team-access-code" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kode Akses Tim
            </label>
            <input
              id="team-access-code"
              type="password"
              required
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan kode akses..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {pinError && <p className="mt-2 text-xs font-semibold text-rose-600">{pinError}</p>}
          </div>

          <button
            type="submit"
            disabled={verifyingPin}
            className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {verifyingPin ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
          </button>

          <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Dilindungi Cloudflare Worker Access Gate & Rate Limiter
          </p>
        </form>
      </div>
    );
  }

  const hasAnyCrawlerKey =
    serverStatus.hasServerSerperKey ||
    serverStatus.hasServerGoogleKey ||
    Boolean(settings.serperApiKey) ||
    Boolean(settings.googlePlacesApiKey);

  return (
    <div className="min-h-dvh flex bg-[#F4F7FB]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1528] text-slate-200 border-r border-slate-800/80">
        {/* Brand */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-white leading-none">
              Kasio POS
            </h1>
            <p className="text-[11px] font-medium text-blue-300 mt-1">Sales & Lead Hub</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3.5 py-5 space-y-1 overflow-y-auto" aria-label="Menu Utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {item.teamTag && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-blue-950/80 text-blue-300'
                      }`}
                    >
                      {item.teamTag}
                    </span>
                  )}
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-white text-blue-700' : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Active User Switcher */}
        <div className="p-4 border-t border-white/10 bg-[#081020]">
          <label htmlFor="active-user-select" className="block text-[10px] font-semibold uppercase tracking-wider text-blue-300 mb-1.5">
            Login Sebagai (Simulasi Role)
          </label>
          <select
            id="active-user-select"
            value={activeUser.id}
            onChange={(e) => setSettings({ ...settings, activeUserId: e.target.value })}
            className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-blue-400"
          >
            {team.map((m) => (
              <option key={m.id} value={m.id} className="text-slate-900">
                {m.name} ({ROLE_META[m.role].teamLabel})
              </option>
            ))}
          </select>
        </div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex-1 flex flex-col lg:pl-68 min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
                Kasio POS Marketing & Sales
              </p>
              <p className="text-sm font-bold text-slate-900">
                {navItems.find((i) => i.id === activeTab)?.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-3 py-1">
              <span
                className={`h-2 w-2 rounded-full ${
                  hasAnyCrawlerKey ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span className="text-xs font-semibold text-blue-900">
                {serverStatus.hasServerSerperKey
                  ? 'Serper API Aman (Server)'
                  : hasAnyCrawlerKey
                    ? 'Live Crawler Aktif'
                    : 'Isi API Key di Pengaturan'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                {activeUser.initials}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-slate-900 leading-none">{activeUser.name}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{ROLE_META[activeUser.role].teamLabel}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[82vw] bg-[#0B1528] text-white flex flex-col z-10">
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
                <span className="font-extrabold text-base">Kasio POS Sales Hub</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4.5 w-4.5" />
                        {item.label}
                      </span>
                      {item.teamTag && (
                        <span className="text-[10px] font-bold bg-white/15 px-1.5 py-0.5 rounded">
                          {item.teamTag}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              leads={leads}
              team={team}
              onNavigate={setActiveTab}
              onSelectLead={(lead) => setSelectedLeadId(lead.id)}
            />
          )}

          {activeTab === 'crawler' && (
            <CrawlerView
              existingLeads={leads}
              settings={settings}
              accessCode={accessCode}
              onSaveLeads={handleSaveNewLeads}
              onOpenManualModal={() => setAddModalOpen(true)}
            />
          )}

          {activeTab === 'leads' && (
            <LeadsTableView
              leads={leads}
              team={team}
              onSelectLead={(lead) => setSelectedLeadId(lead.id)}
              onOpenManualModal={() => setAddModalOpen(true)}
            />
          )}

          {activeTab === 'outreach' && (
            <OutreachView
              leads={leads}
              templates={templates}
              activeUser={activeUser}
              onUpdateLead={handleUpdateLead}
            />
          )}

          {activeTab === 'pipeline' && (
            <PipelineView
              leads={leads}
              team={team}
              onMoveStage={handleMoveStage}
              onSelectLead={(lead) => setSelectedLeadId(lead.id)}
            />
          )}

          {activeTab === 'onboarding' && (
            <OnboardingView leads={leads} onUpdateLead={handleUpdateLead} />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              team={team}
              templates={templates}
              settings={settings}
              serverProtected={serverStatus.protected}
              hasServerSerperKey={serverStatus.hasServerSerperKey}
              onAddMember={(m) => setTeam((prev) => [...prev, m])}
              onRemoveMember={(id) => setTeam((prev) => prev.filter((m) => m.id !== id))}
              onAddTemplate={(t) => setTemplates((prev) => [...prev, t])}
              onDeleteTemplate={(id) => setTemplates((prev) => prev.filter((t) => t.id !== id))}
              onSaveSettings={setSettings}
              onResetDemo={handleResetDemo}
            />
          )}
        </main>
      </div>

      {/* Native <dialog> Modals */}
      <LeadDetailModal
        lead={selectedLead}
        team={team}
        activeUser={activeUser}
        onClose={() => setSelectedLeadId(null)}
        onUpdate={handleUpdateLead}
        onDelete={handleDeleteLead}
      />

      <AddLeadModal
        open={addModalOpen}
        existingLeads={leads}
        defaultMrr={settings.defaultMrr}
        onClose={() => setAddModalOpen(false)}
        onAdd={(lead) => setLeads((prev) => [lead, ...prev])}
      />
    </div>
  );
}

export default App;
