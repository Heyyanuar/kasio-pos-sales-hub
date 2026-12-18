import { useState, type FormEvent } from 'react';
import { Globe, Instagram, Mail, MessageCircle, Plus, Trash2 } from 'lucide-react';
import type { ActivityChannel, Lead, LeadStage, TeamMember } from '../types';
import { STAGE_META, STAGE_ORDER } from '../utils/helpers';
import { ModalDialog } from './ModalDialog';

interface LeadDetailModalProps {
  lead: Lead | null;
  team: TeamMember[];
  activeUser: TeamMember;
  onClose: () => void;
  onUpdate: (lead: Lead) => void;
  onDelete: (id: string) => void;
}

export function LeadDetailModal({
  lead,
  team,
  activeUser,
  onClose,
  onUpdate,
  onDelete,
}: LeadDetailModalProps) {
  const [activityChannel, setActivityChannel] = useState<ActivityChannel>('whatsapp');
  const [activityText, setActivityText] = useState('');

  if (!lead) return null;

  const handleFieldChange = <K extends keyof Lead>(field: K, value: Lead[K]) => {
    onUpdate({ ...lead, [field]: value });
  };

  const handleAddActivity = (e: FormEvent) => {
    e.preventDefault();
    if (!activityText.trim()) return;
    onUpdate({
      ...lead,
      activities: [
        {
          id: `act-${Date.now()}`,
          actorName: activeUser.name,
          channel: activityChannel,
          summary: activityText.trim(),
          createdAt: new Date().toLocaleString('id-ID'),
        },
        ...lead.activities,
      ],
    });
    setActivityText('');
  };

  return (
    <ModalDialog
      open={Boolean(lead)}
      onClose={onClose}
      title={lead.businessName}
      subtitle={`${lead.category} • ${lead.city} • Lead Score ${lead.leadScore}/100`}
    >
      <div className="space-y-5">
        {/* Quick Contact Links */}
        <div className="flex flex-wrap gap-2">
          {lead.whatsapp && (
            <a
              href={`https://wa.me/${lead.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp ({lead.phone})
            </a>
          )}
          {lead.email && (
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Mail className="h-3.5 w-3.5" />
              {lead.email}
            </a>
          )}
          {lead.instagram && (
            <a
              href={`https://instagram.com/${lead.instagram.replace('@', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-pink-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-pink-700"
            >
              <Instagram className="h-3.5 w-3.5" />
              {lead.instagram}
            </a>
          )}
          {lead.website && (
            <a
              href={lead.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Globe className="h-3.5 w-3.5" />
              Website
            </a>
          )}
        </div>

        {/* Editable Pipeline Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tahap Pipeline</label>
            <select
              value={lead.stage}
              onChange={(e) => handleFieldChange('stage', e.target.value as LeadStage)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {STAGE_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STAGE_META[s].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">PIC / Penanggung Jawab</label>
            <select
              value={lead.assignedTo}
              onChange={(e) => handleFieldChange('assignedTo', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Estimasi MRR (Rp/bln)</label>
            <input
              type="number"
              value={lead.estimatedMrr}
              onChange={(e) => handleFieldChange('estimatedMrr', Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Jadwal Follow-Up Berikutnya</label>
            <input
              type="date"
              value={lead.nextFollowUp}
              onChange={(e) => handleFieldChange('nextFollowUp', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan Prospek</label>
          <textarea
            rows={2}
            value={lead.notes}
            onChange={(e) => handleFieldChange('notes', e.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
        </div>

        {/* Add Activity */}
        <form onSubmit={handleAddActivity} className="pt-3 border-t border-slate-100 space-y-2.5">
          <p className="text-xs font-bold text-slate-800">Tambah Log Aktivitas / Follow-Up</p>
          <div className="flex gap-2">
            <select
              value={activityChannel}
              onChange={(e) => setActivityChannel(e.target.value as ActivityChannel)}
              className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white"
            >
              <option value="whatsapp">WhatsApp</option>
              <option value="email">Email</option>
              <option value="call">Telepon</option>
              <option value="demo">Demo</option>
              <option value="note">Catatan</option>
            </select>
            <input
              type="text"
              value={activityText}
              onChange={(e) => setActivityText(e.target.value)}
              placeholder="Contoh: Owner minta dikirimkan proposal paket 2 outlet..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Catat
            </button>
          </div>
        </form>

        {/* Timeline */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700">Riwayat Aktivitas ({lead.activities.length})</p>
          {lead.activities.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada aktivitas tercatat.</p>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {lead.activities.map((act) => (
                <div key={act.id} className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="font-bold text-slate-800">
                      {act.actorName} • <span className="uppercase text-blue-700">{act.channel}</span>
                    </span>
                    <span>{act.createdAt}</span>
                  </div>
                  <p className="text-slate-700 mt-1">{act.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Delete */}
        <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
          <button
            type="button"
            onClick={() => {
              onDelete(lead.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Hapus Lead
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
