-- Skema Cloudflare D1 (SQLite) siap pakai untuk upgrade dari LocalStorage ke Database Cloud D1
-- Jalankan nanti: npx wrangler d1 create kasio-sales-db
-- Lalu: npx wrangler d1 execute kasio-sales-db --file=./schema.sql

CREATE TABLE IF NOT EXISTS team_members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL, -- 'admin' | 'lead_gen' | 'outreach' | 'closer' | 'onboarding'
  phone TEXT,
  avatar_initials TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  business_name TEXT NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  instagram TEXT,
  website TEXT,
  source TEXT NOT NULL, -- 'google_maps' | 'instagram' | 'gofood_grabfood' | 'manual' | 'csv'
  rating REAL DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  lead_score INTEGER DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'new', -- 'new' | 'contacted' | 'follow_up' | 'demo' | 'proposal' | 'won' | 'lost'
  estimated_mrr INTEGER DEFAULT 299000,
  assigned_to TEXT,
  next_follow_up TEXT,
  notes TEXT,
  onboarding_json TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lead_activities (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  channel TEXT NOT NULL, -- 'whatsapp' | 'email' | 'instagram' | 'call' | 'demo' | 'note'
  summary TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS message_templates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  channel TEXT NOT NULL, -- 'whatsapp' | 'email'
  subject TEXT,
  body TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_leads_stage ON leads(stage);
CREATE INDEX IF NOT EXISTS idx_leads_city ON leads(city);
CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone);
