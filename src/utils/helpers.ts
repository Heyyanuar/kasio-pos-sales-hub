import type { Lead, LeadSource, LeadStage, TeamRole } from '../types';

export const STAGE_META: Record<
  LeadStage,
  { label: string; color: string; badgeClass: string; dotClass: string }
> = {
  new: {
    label: 'New Lead',
    color: '#2563eb',
    badgeClass: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200',
    dotClass: 'bg-blue-600',
  },
  contacted: {
    label: 'Contacted',
    color: '#0284c7',
    badgeClass: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
    dotClass: 'bg-sky-500',
  },
  follow_up: {
    label: 'Follow Up',
    color: '#d97706',
    badgeClass: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
    dotClass: 'bg-amber-500',
  },
  demo: {
    label: 'Demo Scheduled',
    color: '#4f46e5',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200',
    dotClass: 'bg-indigo-600',
  },
  proposal: {
    label: 'Proposal',
    color: '#7c3aed',
    badgeClass: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200',
    dotClass: 'bg-violet-600',
  },
  won: {
    label: 'Closed Won',
    color: '#059669',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  lost: {
    label: 'Closed Lost',
    color: '#64748b',
    badgeClass: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
    dotClass: 'bg-slate-400',
  },
};

export const STAGE_ORDER: LeadStage[] = [
  'new',
  'contacted',
  'follow_up',
  'demo',
  'proposal',
  'won',
  'lost',
];

export const ROLE_META: Record<TeamRole, { label: string; teamLabel: string; badgeClass: string }> = {
  admin: {
    label: 'Sales Manager / Admin',
    teamLabel: 'Management',
    badgeClass: 'bg-slate-900 text-white',
  },
  lead_gen: {
    label: 'Lead Generation / Crawler',
    teamLabel: 'Tim 1',
    badgeClass: 'bg-blue-100 text-blue-800',
  },
  outreach: {
    label: 'SDR / Outreach & Follow-Up',
    teamLabel: 'Tim 2',
    badgeClass: 'bg-sky-100 text-sky-800',
  },
  closer: {
    label: 'Account Executive / Closer',
    teamLabel: 'Tim 3',
    badgeClass: 'bg-indigo-100 text-indigo-800',
  },
  onboarding: {
    label: 'Onboarding & Implementation',
    teamLabel: 'Tim 4',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
};

export const SOURCE_LABELS: Record<LeadSource, string> = {
  google_maps: 'Google Maps',
  instagram: 'Instagram / TikTok',
  delivery_dir: 'GoFood / Direktori',
  manual: 'Input Manual',
  csv: 'Import CSV',
};

export function normalizeWa(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function interpolateTemplate(
  text: string,
  lead: Pick<Lead, 'businessName' | 'city' | 'category'>,
  picName: string,
): string {
  return text
    .replace(/\{nama_usaha\}/g, lead.businessName)
    .replace(/\{kota\}/g, lead.city)
    .replace(/\{kategori\}/g, lead.category)
    .replace(/\{pic_sales\}/g, picName);
}

export function calculateScore(lead: {
  whatsapp?: string;
  email?: string;
  instagram?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
}): number {
  let score = 20;
  if (lead.whatsapp) score += 25;
  if (lead.email) score += 15;
  if (lead.instagram) score += 10;
  if (lead.website) score += 5;
  if ((lead.rating ?? 0) >= 4.4) score += 10;
  if ((lead.reviewCount ?? 0) >= 100) score += 15;
  else if ((lead.reviewCount ?? 0) >= 40) score += 8;
  return Math.min(100, score);
}

export function isDuplicateLead(
  existingLeads: Lead[],
  candidate: { businessName: string; phone?: string; whatsapp?: string },
): boolean {
  const normName = candidate.businessName.trim().toLowerCase();
  const normWa = normalizeWa(candidate.whatsapp || candidate.phone || '');
  return existingLeads.some((l) => {
    const sameName = l.businessName.trim().toLowerCase() === normName;
    const samePhone = normWa && normalizeWa(l.whatsapp || l.phone) === normWa;
    return sameName || Boolean(samePhone);
  });
}

export function exportLeadsToCsv(leads: Lead[]): void {
  const headers = [
    'Nama Usaha',
    'Kategori',
    'Kota',
    'Alamat',
    'Telepon',
    'WhatsApp',
    'Email',
    'Instagram',
    'Website',
    'Sumber',
    'Rating',
    'Review',
    'Lead Score',
    'Stage',
    'Estimasi MRR',
    'Next Follow Up',
    'Catatan',
  ];

  const escapeCsv = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = leads.map((l) =>
    [
      l.businessName,
      l.category,
      l.city,
      l.address,
      l.phone,
      l.whatsapp,
      l.email,
      l.instagram,
      l.website,
      SOURCE_LABELS[l.source],
      l.rating,
      l.reviewCount,
      l.leadScore,
      STAGE_META[l.stage].label,
      l.estimatedMrr,
      l.nextFollowUp,
      l.notes,
    ]
      .map(escapeCsv)
      .join(','),
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kasio-pos-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
