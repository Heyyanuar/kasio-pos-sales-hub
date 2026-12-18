import { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Copy,
  Mail,
  MessageCircle,
  Send,
  Sparkles,
} from 'lucide-react';
import type { Lead, MessageTemplate, TeamMember } from '../types';
import { interpolateTemplate, STAGE_META } from '../utils/helpers';

interface OutreachViewProps {
  leads: Lead[];
  templates: MessageTemplate[];
  activeUser: TeamMember;
  onUpdateLead: (lead: Lead) => void;
}

export function OutreachView({
  leads,
  templates,
  activeUser,
  onUpdateLead,
}: OutreachViewProps) {
  const outreachQueue = useMemo(
    () =>
      leads
        .filter((l) => l.stage === 'new' || l.stage === 'contacted' || l.stage === 'follow_up')
        .sort((a, b) => b.leadScore - a.leadScore),
    [leads],
  );

  const [selectedLeadId, setSelectedLeadId] = useState<string>(outreachQueue[0]?.id || '');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id || '');
  const [subjectText, setSubjectText] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedLead = outreachQueue.find((l) => l.id === selectedLeadId) || outreachQueue[0];
  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId) || templates[0];

  useEffect(() => {
    if (!selectedLead || !selectedTemplate) return;
    setSubjectText(
      selectedTemplate.subject
        ? interpolateTemplate(selectedTemplate.subject, selectedLead, activeUser.name)
        : `Penawaran Kasio POS untuk ${selectedLead.businessName}`,
    );
    setMessageBody(interpolateTemplate(selectedTemplate.body, selectedLead, activeUser.name));
    setFeedback(null);
  }, [selectedLead?.id, selectedTemplate?.id, activeUser.name]);

  const recordOutreach = (channel: 'whatsapp' | 'email', nextStage: 'contacted' | 'follow_up' | 'demo') => {
    if (!selectedLead) return;
    const nextDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const updated: Lead = {
      ...selectedLead,
      stage: nextStage,
      assignedTo: nextStage === 'demo' ? 'tm-3' : selectedLead.assignedTo,
      nextFollowUp: nextDate,
      activities: [
        {
          id: `act-${Date.now()}`,
          actorName: activeUser.name,
          channel: nextStage === 'demo' ? 'demo' : channel,
          summary:
            nextStage === 'demo'
              ? `Lead tertarik! Dijadwalkan demo dan diteruskan ke Tim 3 (Closer).`
              : `Kirim pesan ${channel.toUpperCase()} menggunakan template "${selectedTemplate?.title || 'Custom'}".`,
          createdAt: new Date().toLocaleString('id-ID'),
        },
        ...selectedLead.activities,
      ],
    };
    onUpdateLead(updated);
    setFeedback(
      nextStage === 'demo'
        ? `${selectedLead.businessName} berhasil dipindahkan ke Demo Scheduled (Tim 3)!`
        : `Aktivitas ${channel.toUpperCase()} tercatat! Jadwal follow-up berikutnya: ${nextDate}.`,
    );
  };

  const handleSendWhatsApp = () => {
    if (!selectedLead?.whatsapp) return;
    const url = `https://wa.me/${selectedLead.whatsapp}?text=${encodeURIComponent(messageBody)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    recordOutreach('whatsapp', selectedLead.stage === 'new' ? 'contacted' : 'follow_up');
  };

  const handleSendEmail = () => {
    if (!selectedLead?.email) return;
    const url = `mailto:${selectedLead.email}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(messageBody)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    recordOutreach('email', selectedLead.stage === 'new' ? 'contacted' : 'follow_up');
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(messageBody);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Send className="h-5 w-5 text-blue-600" />
          Outreach & Follow-Up Hub (Tim 2)
        </h2>
        <p className="text-sm text-slate-500">
          Kirim pesan WhatsApp & Email personalisasi otomatis dalam 1 klik, catat progres, dan booking jadwal demo untuk Tim 3.
        </p>
      </div>

      {outreachQueue.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center border border-slate-200">
          <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Antrean Outreach Kosong</h3>
          <p className="text-sm text-slate-500 mt-1">
            Semua leads baru sudah diproses ke tahap Demo / Closing. Cari leads baru di Lead Crawler Studio!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Queue List */}
          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden flex flex-col max-h-[660px]">
            <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Antrean Follow-Up ({outreachQueue.length})
              </span>
              <span className="text-[11px] font-medium text-blue-600">Urut Skor Tertinggi</span>
            </div>
            <div className="divide-y divide-slate-100 overflow-y-auto">
              {outreachQueue.map((lead) => {
                const active = selectedLead?.id === lead.id;
                return (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      active ? 'bg-blue-50/80 border-l-4 border-l-blue-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 truncate">{lead.businessName}</p>
                      <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-bold text-blue-700">
                        {lead.leadScore}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lead.category} • {lead.city}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STAGE_META[lead.stage].badgeClass}`}>
                        {STAGE_META[lead.stage].label}
                      </span>
                      <span className="text-[11px] text-slate-400">Next: {lead.nextFollowUp}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Composer */}
          {selectedLead && (
            <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200/80 shadow-xs p-6 space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{selectedLead.businessName}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedLead.address} • {selectedLead.category}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <span className="font-semibold text-emerald-700">
                      WA: {selectedLead.phone || 'Tidak tersedia'}
                    </span>
                    <span className="font-semibold text-blue-700">
                      Email: {selectedLead.email || 'Tidak tersedia'}
                    </span>
                    {selectedLead.instagram && (
                      <span className="font-semibold text-pink-600">IG: {selectedLead.instagram}</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => recordOutreach('whatsapp', 'demo')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors cursor-pointer shrink-0"
                >
                  <CalendarCheck className="h-4 w-4" />
                  Booking Demo (Ke Tim 3)
                </button>
              </div>

              {/* Template Picker */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Pilih Template Pesan Otomatis
                </label>
                <div className="flex flex-wrap gap-2">
                  {templates.map((tpl) => {
                    const active = selectedTemplate?.id === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setSelectedTemplateId(tpl.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                        }`}
                      >
                        {tpl.channel === 'whatsapp' ? (
                          <MessageCircle className="h-3.5 w-3.5" />
                        ) : (
                          <Mail className="h-3.5 w-3.5" />
                        )}
                        {tpl.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subject (for Email) */}
              {selectedTemplate?.channel === 'email' && (
                <div>
                  <label htmlFor="outreach-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                    Subjek Email
                  </label>
                  <input
                    id="outreach-subject"
                    type="text"
                    value={subjectText}
                    onChange={(e) => setSubjectText(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              {/* Message Body */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="outreach-body" className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                    Isi Pesan (Sudah dipersonalisasi otomatis)
                  </label>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? 'Tersalin!' : 'Salin Teks'}
                  </button>
                </div>
                <textarea
                  id="outreach-body"
                  rows={8}
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3.5 text-sm leading-relaxed focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {feedback && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                  {feedback}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  disabled={!selectedLead.whatsapp}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" />
                  Kirim via WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleSendEmail}
                  disabled={!selectedLead.email}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Mail className="h-4 w-4" />
                  Kirim via Email
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
