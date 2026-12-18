export type TeamRole = 'admin' | 'lead_gen' | 'outreach' | 'closer' | 'onboarding';

export type LeadStage =
  | 'new'
  | 'contacted'
  | 'follow_up'
  | 'demo'
  | 'proposal'
  | 'won'
  | 'lost';

export type LeadSource =
  | 'google_maps'
  | 'instagram'
  | 'delivery_dir'
  | 'manual'
  | 'csv';

export type ActivityChannel = 'whatsapp' | 'email' | 'instagram' | 'call' | 'demo' | 'note';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  phone: string;
  initials: string;
}

export interface LeadActivity {
  id: string;
  actorName: string;
  channel: ActivityChannel;
  summary: string;
  createdAt: string;
}

export interface OnboardingChecklist {
  accountCreated: boolean;
  menuImported: boolean;
  hardwareSetup: boolean;
  staffTrained: boolean;
  goLiveVerified: boolean;
}

export interface Lead {
  id: string;
  businessName: string;
  category: string;
  city: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  website: string;
  source: LeadSource;
  rating: number;
  reviewCount: number;
  leadScore: number;
  stage: LeadStage;
  estimatedMrr: number;
  assignedTo: string; // TeamMember.id
  nextFollowUp: string; // YYYY-MM-DD
  notes: string;
  activities: LeadActivity[];
  onboarding: OnboardingChecklist;
  createdAt: string;
}

export interface MessageTemplate {
  id: string;
  title: string;
  channel: 'whatsapp' | 'email';
  subject?: string;
  body: string;
}

export interface CrawledResult {
  id: string;
  businessName: string;
  category: string;
  city: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  website: string;
  source: 'google_maps' | 'instagram' | 'delivery_dir';
  rating: number;
  reviewCount: number;
  leadScore: number;
  hasPosHint?: string;
}

export interface AppSettings {
  googlePlacesApiKey: string;
  serperApiKey: string;
  defaultMrr: number;
  activeUserId: string;
}

export type ActiveTab =
  | 'dashboard'
  | 'crawler'
  | 'leads'
  | 'outreach'
  | 'pipeline'
  | 'onboarding'
  | 'settings';
