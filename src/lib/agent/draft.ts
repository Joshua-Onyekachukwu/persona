import { buildBrandContext, buildContextPrompt, type BrandContext } from '@/lib/agent/context';
import type { Db } from '@/lib/supabase/db';

export type DraftPlatform = 'x' | 'linkedin';

export type DraftCheck = { id: string; label: string; ok: boolean; detail: string };

export type DraftRef = { type: 'memory' | 'claim'; id: string; text: string };

export type GeneratedDraft = {
  body: string;
  refs: DraftRef[];
  checks: DraftCheck[];
  source: 'model' | 'rows';
};

export type DraftInput = {
  taskTitle: string;
  taskBrief: string;
  platform: DraftPlatform;
  previousBodies?: string[];
};

export const platformLimit: Record<DraftPlatform, number> = { x: 280, linkedin: 3000 };

function words(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

function numbers(value: string): string[] {
  return value.match(/\d[\d,.]*/g) ?? [];
}

function similarity(left: string, right: string): number {
  const a = new Set(words(left));
  const b = new Set(words(right));
  if (a.size === 0 || b.size === 0) {
    return 0;
  }
  let shared = 0;
  for (const word of a) {
    if (b.has(word)) {
      shared += 1;
    }
  }
  return shared / (a.size + b.size - shared);
}

// Every check names what it found, so a person can see why a draft is held.
export function checkDraft(input: {
  body: string;
  platform: DraftPlatform;
  refs: DraftRef[];
  context: BrandContext;
  previousBodies?: string[];
  requireCitations?: boolean;
}): DraftCheck[] {
  const { body, platform, refs, context } = input;
  const bodyLower = body.toLowerCase();
  const checks: DraftCheck[] = [];

  const limit = platformLimit[platform];
  checks.push({
    id: 'length',
    label: `Fits ${platform === 'x' ? 'X' : 'LinkedIn'}`,
    ok: body.length <= limit,
    detail: `${body.length} of ${limit} characters.`,
  });

  const needsCitation = input.requireCitations ?? true;
  checks.push({
    id: 'citations',
    label: 'Uses a saved fact or memory',
    ok: refs.length > 0 || !needsCitation,
    detail:
      refs.length > 0
        ? `Cites ${refs.length} saved row${refs.length === 1 ? '' : 's'}.`
        : needsCitation
          ? 'The text does not point at an accepted claim or a memory row.'
          : 'Your own words. No citation needed.',
  });

  const boundaryHit = context.boundaries.find((boundary) =>
    boundary.topics.some((topic) => bodyLower.includes(topic.toLowerCase())),
  );
  checks.push({
    id: 'boundaries',
    label: 'Keeps every boundary',
    ok: !boundaryHit,
    detail: boundaryHit ? `The text names a boundary topic: ${boundaryHit.content}` : 'No boundary topic appears.',
  });

  const allowedNumbers = new Set(
    [...context.claims.map((claim) => claim.claim), ...context.memories.map((memory) => memory.content)]
      .flatMap((text) => numbers(text))
      .map((number) => number.replace(/[.,]$/, '')),
  );
  const bodyNumbers = numbers(body).map((number) => number.replace(/[.,]$/, ''));
  const unsourced = bodyNumbers.filter((number) => !allowedNumbers.has(number));
  checks.push({
    id: 'numbers',
    label: 'Every number comes from a source',
    ok: unsourced.length === 0,
    detail:
      unsourced.length === 0
        ? bodyNumbers.length === 0
          ? 'No numbers in the text.'
          : 'Every number matches a saved claim or memory.'
        : `Not in your saved facts: ${unsourced.join(', ')}.`,
  });

  const closest = (input.previousBodies ?? [])
    .map((previous) => ({ previous, score: similarity(body, previous) }))
    .sort((a, b) => b.score - a.score)[0];
  const repeated = closest ? closest.score >= 0.8 : false;
  checks.push({
    id: 'duplicate',
    label: 'Not a repeat of the last 14 days',
    ok: !repeated,
    detail: repeated
      ? `Too close to an earlier draft: “${closest.previous.slice(0, 80)}…”`
      : 'No close match in the last 14 days.',
  });

  return checks;
}

export function allChecksPass(checks: DraftCheck[]): boolean {
  return checks.every((check) => check.ok);
}

// Runs every check again against the current rows. A cited memory that was
// removed or edited, or a claim that is no longer accepted, blocks approval.
export async function verifyDraftSources(
  db: Db,
  brandId: string,
  input: {
    body: string;
    platform: DraftPlatform;
    refs: DraftRef[];
    draftSource: string | null;
    previousBodies?: string[];
  },
): Promise<DraftCheck[]> {
  const context = await buildBrandContext(db, brandId, 'draft');
  if (!context) {
    return [{ id: 'context', label: 'Brand context', ok: false, detail: 'The brand context could not be loaded.' }];
  }

  const invalid: string[] = [];
  const activeRefs: DraftRef[] = [];

  for (const ref of input.refs) {
    if (ref.type === 'memory') {
      const { data } = await db
        .from('memory_items')
        .select('id, content, status')
        .eq('id', ref.id)
        .eq('brand_id', brandId)
        .maybeSingle();
      if (!data || data.status !== 'active') {
        invalid.push(ref.text.slice(0, 80));
      } else {
        activeRefs.push({ type: 'memory', id: ref.id, text: String(data.content) });
      }
      continue;
    }

    const { data } = await db
      .from('profile_claims')
      .select('id, claim, status')
      .eq('id', ref.id)
      .eq('brand_id', brandId)
      .maybeSingle();
    if (!data || data.status !== 'accepted') {
      invalid.push(ref.text.slice(0, 80));
    } else {
      activeRefs.push({ type: 'claim', id: ref.id, text: String(data.claim) });
    }
  }

  const checks = checkDraft({
    body: input.body,
    platform: input.platform,
    refs: activeRefs,
    context,
    previousBodies: input.previousBodies,
    requireCitations: input.draftSource !== 'person',
  });

  checks.push({
    id: 'sources',
    label: 'Every cited row is still current',
    ok:
      invalid.length === 0 && (activeRefs.length > 0 || input.draftSource === 'person'),
    detail:
      invalid.length > 0
        ? `A cited row was changed or removed: ${invalid[0]}`
        : activeRefs.length === 0 && input.draftSource !== 'person'
          ? 'No saved row is cited.'
          : 'Every cited row is active and accepted.',
  });

  return checks;
}

// A rejection becomes a lesson. The next plan leaves that topic out, so the
// same rejected idea does not come back.
export async function learnFromRejection(
  db: Db,
  brandId: string,
  contentId: string,
): Promise<{ lesson?: string; error?: string }> {
  const { data: content } = await db
    .from('content_items')
    .select('id, plan_task_id, body')
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();
  if (!content) {
    return { error: 'Draft not found.' };
  }

  let task: { title?: string; brief?: string | null } | null = null;
  if (content.plan_task_id) {
    const { data } = await db
      .from('plan_tasks')
      .select('title, brief')
      .eq('id', content.plan_task_id)
      .eq('brand_id', brandId)
      .maybeSingle();
    task = data as { title?: string; brief?: string | null } | null;
  }

  const { data: strategy } = await db
    .from('brand_strategies')
    .select('pillars')
    .eq('brand_id', brandId)
    .maybeSingle();
  const pillars = ((strategy?.pillars as string[] | undefined) ?? []).filter(Boolean);
  const text = `${task?.title ?? ''} ${task?.brief ?? ''}`.toLowerCase();
  const pillar = pillars.find((item) => text.includes(item.toLowerCase()));
  const fromTitle = (task?.title ?? '').match(/write about\s+(.+?)(?:\s+for\s+|$)/i)?.[1]?.trim();
  const topic = (pillar ?? fromTitle ?? task?.title ?? 'the rejected draft').slice(0, 80);
  const lesson = `Avoid the rejected topic: ${topic}`;

  const { data: existing } = await db
    .from('memory_items')
    .select('id')
    .eq('brand_id', brandId)
    .eq('kind', 'lesson')
    .eq('status', 'active')
    .ilike('content', lesson)
    .maybeSingle();

  if (!existing) {
    const { error } = await db.from('memory_items').insert({
      brand_id: brandId,
      kind: 'lesson',
      content: lesson,
      topics: topic.toLowerCase().split(/\s+/).slice(0, 4),
      confidence: 'stated',
      status: 'active',
    });
    if (error) {
      return { error: error.message };
    }
  }

  return { lesson };
}

// Loads recent text so the duplicate check has something real to compare.
export async function loadRecentBodies(db: Db, brandId: string, days = 14): Promise<string[]> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await db
    .from('content_items')
    .select('body')
    .eq('brand_id', brandId)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(50);

  return ((data ?? []) as { body: string }[]).map((row) => row.body);
}

type ModelReply = { body?: string; memoryIds?: string[]; claimIds?: string[] };

async function callModel(prompt: string, platform: DraftPlatform, limit: number): Promise<ModelReply | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL_FAST;
  if (!apiKey || !model) {
    return null;
  }

  const system = [
    'You write one professional social post from saved facts.',
    'Use only the facts in the context. Never invent a number, a result, a person or a quote.',
    'Obey every boundary. Plain text only, no markdown, no hashtags unless a voice note asks for them.',
    'Cite the rows you used by id.',
    'Return JSON only: {"body": string, "memoryIds": string[], "claimIds": string[]}',
  ].join(' ');

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'http://127.0.0.1:3000',
      'X-Title': 'Persona',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        {
          role: 'user',
          content: `${prompt}\n\nPlatform: ${platform}. Stay under ${limit} characters.`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.5,
      max_tokens: 900,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = payload.choices?.[0]?.message?.content;
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as ModelReply;
  } catch {
    return null;
  }
}

// The model is unavailable (no key, a failed call or a daily limit). The
// fallback copies one saved row into a short draft. It adds no words of its
// own, so nothing is invented and the person edits it into a post.
export function buildDraftFromRows(context: BrandContext, input: DraftInput): GeneratedDraft | null {
  const claim = context.claims[0];
  const memory = context.facts[0] ?? context.lessons[0] ?? context.preferences[0];
  const ref: DraftRef | null = claim
    ? { type: 'claim', id: claim.id, text: claim.claim }
    : memory
      ? { type: 'memory', id: memory.id, text: memory.content }
      : null;

  if (!ref) {
    return null;
  }

  const limit = platformLimit[input.platform];
  let body = ref.text.trim();
  if (body.length > limit) {
    body = `${body.slice(0, limit - 1).trimEnd()}…`;
  }

  return {
    body,
    refs: [ref],
    checks: checkDraft({
      body,
      platform: input.platform,
      refs: [ref],
      context,
      previousBodies: input.previousBodies,
    }),
    source: 'rows',
  };
}

// One retry, then null. A missing key or a failed call turns the feature off;
// it never writes filler text.
export async function buildDraftWithModel(
  context: BrandContext,
  input: DraftInput,
): Promise<GeneratedDraft | null> {
  const limit = platformLimit[input.platform];
  const prompt = `${buildContextPrompt({ ...context, taskBrief: input.taskBrief })}\n\nWrite the post for: ${input.taskTitle}`;

  let reply: ModelReply | null = null;
  for (let attempt = 0; attempt < 2 && !reply; attempt += 1) {
    try {
      reply = await callModel(prompt, input.platform, limit);
    } catch {
      reply = null;
    }
  }

  const body = reply?.body?.trim();
  if (!body) {
    return null;
  }

  const memoryRefs: DraftRef[] = (reply?.memoryIds ?? [])
    .map((id) => context.memories.find((memory) => memory.id === id))
    .filter((memory): memory is NonNullable<typeof memory> => Boolean(memory))
    .map((memory) => ({ type: 'memory' as const, id: memory.id, text: memory.content }));

  const claimRefs: DraftRef[] = (reply?.claimIds ?? [])
    .map((id) => context.claims.find((claim) => claim.id === id))
    .filter((claim): claim is NonNullable<typeof claim> => Boolean(claim))
    .map((claim) => ({ type: 'claim' as const, id: claim.id, text: claim.claim }));

  const refs = [...memoryRefs, ...claimRefs];
  const text = body.slice(0, 3000);

  return {
    body: text,
    refs,
    checks: checkDraft({
      body: text,
      platform: input.platform,
      refs,
      context,
      previousBodies: input.previousBodies,
    }),
    source: 'model',
  };
}
