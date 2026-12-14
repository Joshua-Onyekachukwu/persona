import { listMemory, type MemoryItem } from '@/lib/agent/memory';
import type { Db } from '@/lib/supabase/db';

export type ContextPurpose = 'plan' | 'draft' | 'reply' | 'report' | 'chat';

export type ContextClaim = { id: string; claim: string; category: string };

export type ContextAudience = { name: string; description: string | null; keywords: string[] };

export type BrandContext = {
  brandId: string;
  brandName: string;
  purpose: ContextPurpose;
  summary: string | null;
  voiceNotes: string | null;
  positioning: string | null;
  pillars: string[];
  cadence: 'light' | 'steady' | 'heavy';
  goal: { title: string; metric: string | null } | null;
  audiences: ContextAudience[];
  claims: ContextClaim[];
  memories: MemoryItem[];
  boundaries: MemoryItem[];
  facts: MemoryItem[];
  preferences: MemoryItem[];
  lessons: MemoryItem[];
  interactions: MemoryItem[];
  permissions: { action: string; level: string }[];
  platformRules: { platform: string; action: string; availability: string; notes: string | null }[];
  topic: string | null;
  taskBrief: string | null;
};

export type ContextOptions = { topic?: string | null; taskBrief?: string | null; platform?: string | null };

type Row = Record<string, unknown>;

function words(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

// A memory is on topic when its topics match the brief, or when its text does.
function topicScore(memory: MemoryItem, terms: string[]): number {
  if (terms.length === 0) {
    return 0;
  }
  const topics = memory.topics.map((topic) => topic.toLowerCase());
  let score = 0;
  for (const term of terms) {
    if (topics.includes(term)) {
      score += 3;
    } else if (topics.some((topic) => topic.includes(term))) {
      score += 2;
    } else if (memory.content.toLowerCase().includes(term)) {
      score += 1;
    }
  }
  return score;
}

function pickMemories(memories: MemoryItem[], purpose: ContextPurpose, terms: string[]): MemoryItem[] {
  const boundaries = memories.filter((memory) => memory.kind === 'boundary');
  const rest = memories.filter((memory) => memory.kind !== 'boundary');
  const limit = purpose === 'draft' ? 10 : purpose === 'chat' ? 30 : purpose === 'reply' ? 8 : 20;

  const ranked =
    terms.length > 0
      ? [...rest].sort((a, b) => topicScore(b, terms) - topicScore(a, terms) || b.updated_at.localeCompare(a.updated_at))
      : rest;

  return [...boundaries, ...ranked.slice(0, limit)];
}

// One server function for every prompt. It loads only the rows the purpose
// needs, and it always keeps every boundary.
export async function buildBrandContext(
  db: Db,
  brandId: string,
  purpose: ContextPurpose,
  options: ContextOptions = {},
): Promise<BrandContext | null> {
  const [brand, strategy, goals, audiences, claims, profile, memories, permissions, platformRules] = await Promise.all([
    db.from('brands').select('name').eq('id', brandId).maybeSingle(),
    db.from('brand_strategies').select('positioning, pillars, cadence').eq('brand_id', brandId).maybeSingle(),
    db.from('user_goals').select('title, metric, status').eq('brand_id', brandId).order('created_at', {
      ascending: false,
    }),
    db
      .from('audience_segments')
      .select('name, description, keywords')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: true }),
    db
      .from('profile_claims')
      .select('id, claim, category, status')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: true }),
    db.from('professional_profiles').select('summary, voice_notes').eq('brand_id', brandId).maybeSingle(),
    listMemory(db, brandId, { limit: 200 }),
    db.from('autonomy_policies').select('action, level').eq('brand_id', brandId),
    db.from('platform_capabilities').select('platform, action, availability, notes').order('platform', {
      ascending: true,
    }),
  ]);

  if (!brand.data) {
    return null;
  }

  const cadenceValue = (strategy.data?.cadence as { level?: string } | null)?.level;
  const cadence: BrandContext['cadence'] =
    cadenceValue === 'light' || cadenceValue === 'heavy' ? cadenceValue : 'steady';
  const activeGoal = ((goals.data ?? []) as Row[]).find((row) => row.status === 'active');

  const terms = words(`${options.topic ?? ''} ${options.taskBrief ?? ''}`).slice(0, 12);
  const selected = pickMemories(memories, purpose, terms);
  const claimLimit = purpose === 'draft' || purpose === 'reply' ? 10 : 40;
  const acceptedClaims = ((claims.data ?? []) as Row[])
    .filter((row) => row.status === 'accepted')
    .slice(0, claimLimit)
    .map((row) => ({ id: String(row.id), claim: String(row.claim), category: String(row.category) }));

  return {
    brandId,
    brandName: String(brand.data.name),
    purpose,
    summary: (profile.data?.summary as string | undefined) ?? null,
    voiceNotes: (profile.data?.voice_notes as string | undefined) ?? null,
    positioning: (strategy.data?.positioning as string | undefined) ?? null,
    pillars: ((strategy.data?.pillars as string[] | undefined) ?? []).filter(Boolean),
    cadence,
    goal: activeGoal
      ? { title: String(activeGoal.title), metric: (activeGoal.metric as string | null) ?? null }
      : null,
    audiences: ((audiences.data ?? []) as Row[]).map((row) => ({
      name: String(row.name),
      description: (row.description as string | null) ?? null,
      keywords: (row.keywords as string[] | undefined) ?? [],
    })),
    claims: acceptedClaims,
    memories: selected,
    boundaries: selected.filter((memory) => memory.kind === 'boundary'),
    facts: selected.filter((memory) => memory.kind === 'fact'),
    preferences: selected.filter((memory) => memory.kind === 'preference'),
    lessons: selected.filter((memory) => memory.kind === 'lesson'),
    interactions: selected.filter((memory) => memory.kind === 'interaction'),
    permissions: ((permissions.data ?? []) as Row[]).map((row) => ({
      action: String(row.action),
      level: String(row.level),
    })),
    platformRules: ((platformRules.data ?? []) as Row[]).map((row) => ({
      platform: String(row.platform),
      action: String(row.action),
      availability: String(row.availability),
      notes: (row.notes as string | null) ?? null,
    })),
    topic: options.topic ?? null,
    taskBrief: options.taskBrief ?? null,
  };
}

// Boundaries first: they are never truncated and they set the frame for the
// rest of the prompt.
export function buildContextPrompt(context: BrandContext): string {
  const lines: string[] = [];
  lines.push(`Brand: ${context.brandName}`);
  if (context.positioning) {
    lines.push(`Positioning: ${context.positioning}`);
  }
  if (context.summary) {
    lines.push(`Profile summary: ${context.summary}`);
  }
  if (context.goal) {
    lines.push(`Goal: ${context.goal.title}${context.goal.metric ? ` (measure: ${context.goal.metric})` : ''}`);
  }
  if (context.pillars.length > 0) {
    lines.push(`Pillars: ${context.pillars.join(', ')}`);
  }
  lines.push(`Cadence: ${context.cadence}`);
  if (context.audiences.length > 0) {
    lines.push(
      `Audiences: ${context.audiences
        .map((audience) => `${audience.name}${audience.keywords.length ? ` (${audience.keywords.join(', ')})` : ''}`)
        .join('; ')}`,
    );
  }
  if (context.voiceNotes) {
    lines.push(`Voice notes: ${context.voiceNotes}`);
  }

  if (context.boundaries.length > 0) {
    lines.push('Boundaries (never break these):');
    for (const boundary of context.boundaries) {
      lines.push(`- ${boundary.content} [topics: ${boundary.topics.join(', ') || 'none'}]`);
    }
  }

  if (context.claims.length > 0) {
    lines.push('Accepted facts (use only these; cite the id):');
    for (const claim of context.claims) {
      lines.push(`- ${claim.id}: ${claim.claim}`);
    }
  }

  if (context.facts.length > 0) {
    lines.push('Remembered facts:');
    for (const fact of context.facts) {
      lines.push(`- ${fact.content}`);
    }
  }

  if (context.preferences.length > 0) {
    lines.push('Preferences:');
    for (const preference of context.preferences) {
      lines.push(`- ${preference.content}`);
    }
  }

  if (context.lessons.length > 0) {
    lines.push('What worked before:');
    for (const lesson of context.lessons) {
      lines.push(`- ${lesson.content}`);
    }
  }

  if (context.taskBrief) {
    lines.push(`Task: ${context.taskBrief}`);
  }

  return lines.join('\n');
}
