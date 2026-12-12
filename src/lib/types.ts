export type Brand = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  kind: 'personal' | 'company' | 'community';
  status: 'active' | 'paused' | 'archived';
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  user_id: string;
  display_name: string | null;
  headline: string | null;
  timezone: string;
};

export type PlatformCapability = {
  platform: string;
  action: string;
  availability: 'open' | 'limited' | 'closed' | 'needs_approval';
  notes: string | null;
};

export type ProfileSource = {
  id: string;
  brand_id: string;
  kind: 'url' | 'text' | 'file' | 'import';
  url: string | null;
  title: string | null;
  raw_text: string | null;
  created_at: string;
};

export type ProfileClaim = {
  id: string;
  brand_id: string;
  source_id: string | null;
  claim: string;
  category: 'role' | 'project' | 'win' | 'skill' | 'writing' | 'other';
  confidence: number;
  status: 'proposed' | 'accepted' | 'rejected';
  created_at: string;
};

export type ProfessionalProfile = {
  id: string;
  brand_id: string;
  summary: string | null;
  voice_notes: string | null;
};

export type Goal = {
  id: string;
  brand_id: string;
  title: string;
  metric: string | null;
  target_date: string | null;
  status: 'active' | 'done' | 'dropped';
};
