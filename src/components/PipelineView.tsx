import { useState, type DragEvent } from 'react';
import { ArrowRight, Kanban, MessageCircle, Star } from 'lucide-react';
import type { Lead, LeadStage, TeamMember } from '../types';
import { formatRupiah, STAGE_META, STAGE_ORDER } from '../utils/helpers';

interface PipelineViewProps {
  leads: Lead[];
  team: TeamMember[];
  onMoveStage: (leadId: string, newStage: LeadStage) => void;
  onSelectLead: (lead: Lead) => void;
}

export function PipelineView({ leads, team, onMoveStage, onSelectLead }: PipelineViewProps) {
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);

  const handleDragStart = (e: DragEvent, leadId: string) => {
    setDraggedLeadId(leadId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: DragEvent, stage: LeadStage) => {
    e.preventDefault();
    if (draggedLeadId) {
      onMoveStage(draggedLeadId, stage);
    }
    setDraggedLeadId(null);
    setDragOverStage(null);
  };

  const getNextStage = (current: LeadStage): LeadStage | null => {
    const idx = STAGE_ORDER.indexOf(current);
    if (idx === -1 || idx >= STAGE_ORDER.length - 2) return null; // stop before lost
    return STAGE_ORDER[idx + 1];
  };

  const getInitials = (id: string) => team.find((m) => m.id === id)?.initials || '??';

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Kanban className="h-5 w-5 text-blue-600" />
          Sales Pipeline Kanban (Tim 3 — Closer)
        </h2>
        <p className="text-sm text-slate-500">
          Geser (drag & drop) kartu prospek antar tahap atau klik tombol panah untuk memindahkan status sampai Closed Won.
        </p>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGE_ORDER.map((stage) => {
          const meta = STAGE_META[stage];
          const stageLeads = leads.filter((l) => l.stage === stage);
          const stageMrr = stageLeads.reduce((sum, l) => sum + l.estimatedMrr, 0);
          const isOver = dragOverStage === stage;

          return (
            <div
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={(e) => handleDrop(e, stage)}
              className={`w-72 shrink-0 rounded-2xl border p-3 flex flex-col max-h-[72vh] transition-colors ${
                isOver
                  ? 'border-blue-500 bg-blue-50/70'
                  : 'border-slate-200/80 bg-slate-100/70'
              }`}
            >
              {/* Column Header */}
              <div className="mb-3 px-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      {meta.label}
                    </h3>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-700 border border-slate-200">
                    {stageLeads.length}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-blue-700 mt-1">
                  {formatRupiah(stageMrr)}/bln
                </p>
              </div>

              {/* Cards */}
              <div className="space-y-2.5 overflow-y-auto flex-1 pr-0.5">
                {stageLeads.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-400">
                    Belum ada prospek
                  </div>
                ) : (
                  stageLeads.map((lead) => {
                    const nextStage = getNextStage(lead.stage);
                    return (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, lead.id)}
                        className="rounded-xl bg-white p-3.5 border border-slate-200/90 shadow-2xs hover:border-blue-300 hover:shadow-sm transition-all cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectLead(lead)}
                            className="text-left text-sm font-bold text-slate-900 hover:text-blue-600 cursor-pointer leading-snug"
                          >
                            {lead.businessName}
                          </button>
                          <span
                            title="PIC"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white"
                          >
                            {getInitials(lead.assignedTo)}
                          </span>
                        </div>

                        <p className="text-xs text-slate-500 mt-1">
                          {lead.category} • {lead.city}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">
                            {formatRupiah(lead.estimatedMrr)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {lead.rating || '-'} • Skor {lead.leadScore}
                          </span>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          {lead.whatsapp ? (
                            <a
                              href={`https://wa.me/${lead.whatsapp}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Chat WA
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-400">Tanpa WA</span>
                          )}

                          {nextStage && (
                            <button
                              type="button"
                              onClick={() => onMoveStage(lead.id, nextStage)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                            >
                              {STAGE_META[nextStage].label.split(' ')[0]}
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
