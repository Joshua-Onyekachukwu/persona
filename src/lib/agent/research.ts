import { writeAudit } from '@/lib/agent/audit';
import { recordInjection, scanUntrusted } from '@/lib/agent/safety';
import { tavilySearch, type WebResult } from '@/lib/integrations/tavily';
import type { Db } from '@/lib/supabase/db';

const DAY_MS = 24 * 60 * 60 * 1000;

export type ResearchOutcome = { results: WebResult[]; cached: boolean; ignored?: number; error?: string };

export type PersonCandidate = {
  name: string;
  handle: string;
  platform: 'x' | 'linkedin';
  profileUrl: string;
  reason: string;
};

export const relationshipStages = ['found', 'contacted', 'replied', 'warm', 'dormant'] as const;

export type RelationshipStage = (typeof relationshipStages)[number];

export type PersonRow = {
  id: string;
  name: string;
  handle: string | null;
  platform: string | null;
  profile_url: string | null;
  source_url: string | null;
  reason: string | null;
  topic: string | null;
  stage: RelationshipStage;
  next_step: string | null;
  last_touch_at: string | null;
  created_at: string;
};

const xReserved = new Set([
  'home',
  'explore',
  'search',
  'i',
  'hashtag',
  'settings',
  'login',
  'signup',
  'messages',
  'notifications',
  'compose',
  'intent',
  'share',
  'tos',
  'privacy',
]);

function cleanSnippet(value: string): string {
  return value
    .replace(/^#+\s*/, '')
    .replace(/\b(Description|Headline|About|Experience):\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);
}

function cleanName(title: string, handle: string): string {
  const stripped = title
    .replace(/\s*\/\s*X\s*$/i, '')
    .replace(/\s*\|\s*LinkedIn\s*$/i, '')
    .replace(/\s*\(@[^)]+\)\s*/g, ' ')
    .replace(/\s*-\s*LinkedIn\s*$/i, '');
  const first = stripped.split(/\s+[-–|]\s+/)[0].trim();
  const name = (first || handle).slice(0, 80);
  return name.length > 0 ? name : handle;
}

// Reads a profile URL from a result. Only a person profile counts; a post, a
// company page or a search page is dropped.
export function peopleFromResults(results: WebResult[]): PersonCandidate[] {
  const seen = new Set<string>();
  const people: PersonCandidate[] = [];

  for (const result of results) {
    let url: URL;
    try {
      url = new URL(result.url);
    } catch {
      continue;
    }

    const host = url.hostname.replace(/^www\.|^mobile\./, '');
    const segments = url.pathname.split('/').filter(Boolean);

    if (host === 'x.com' || host === 'twitter.com') {
      if (segments.length !== 1) {
        continue;
      }
      const handle = segments[0];
      if (!/^[A-Za-z0-9_]{2,15}$/.test(handle) || xReserved.has(handle.toLowerCase())) {
        continue;
      }
      const profileUrl = `https://x.com/${handle}`;
      if (seen.has(profileUrl)) {
        continue;
      }
      seen.add(profileUrl);
      people.push({
        name: cleanName(result.title, handle),
        handle,
        platform: 'x',
        profileUrl,
        reason: result.content || `Found for this topic on X.`,
      });
      continue;
    }

    if (host === 'linkedin.com') {
      if (segments[0] !== 'in' || !segments[1]) {
        continue;
      }
      const handle = segments[1];
      const profileUrl = `https://www.linkedin.com/in/${handle}`;
      if (seen.has(profileUrl)) {
        continue;
      }
      seen.add(profileUrl);
      people.push({
        name: cleanName(result.title, handle),
        handle,
        platform: 'linkedin',
        profileUrl,
        reason: result.content || 'Found for this topic on LinkedIn.',
      });
    }
  }

  return people;
}

// A web result is data. A result that contains an instruction is dropped and
// the event is logged; the instruction is never followed.
export async function screenResults(
  db: Db,
  brandId: string,
  source: 'search' | 'people',
  results: WebResult[],
): Promise<{ safe: WebResult[]; ignored: number }> {
  const safe: WebResult[] = [];
  const matched = new Set<string>();
  let ignored = 0;
  let firstUrl: string | null = null;

  for (const result of results) {
    const scan = scanUntrusted(`${result.title}\n${result.content}`);
    if (scan.flagged) {
      ignored += 1;
      firstUrl = firstUrl ?? result.url;
      for (const id of scan.matched) {
        matched.add(id);
      }
      continue;
    }
    safe.push(result);
  }

  if (ignored > 0) {
    await recordInjection(db, brandId, { source, matched: [...matched], url: firstUrl });
  }

  return { safe, ignored };
}

// One result per brand and topic is kept for a day. A second visit reads the
// cache and spends no search credit.
export async function searchTopic(db: Db, brandId: string, topic: string, maxResults = 8): Promise<ResearchOutcome> {
  const key = topic.trim().toLowerCase();
  if (key.length < 3) {
    return { results: [], cached: false, error: 'Use at least 3 characters.' };
  }

  const { data: cached } = await db
    .from('research_results')
    .select('results, expires_at')
    .eq('brand_id', brandId)
    .eq('topic', key)
    .maybeSingle();

  if (cached && new Date(cached.expires_at as string).getTime() > Date.now()) {
    const screened = await screenResults(db, brandId, 'search', (cached.results ?? []) as WebResult[]);
    return { results: screened.safe, cached: true, ignored: screened.ignored };
  }

  const search = await tavilySearch(topic, { maxResults });
  if (search.error) {
    return { results: [], cached: false, error: search.error };
  }

  const screened = await screenResults(db, brandId, 'search', search.results);

  await db.from('research_results').upsert(
    {
      brand_id: brandId,
      topic: key,
      results: screened.safe,
      provider: 'tavily',
      expires_at: new Date(Date.now() + DAY_MS).toISOString(),
    },
    { onConflict: 'brand_id,topic' },
  );

  return { results: screened.safe, cached: false, ignored: screened.ignored };
}

export type PillarWatch = {
  pillar: string;
  results: WebResult[];
  expiresAt: string | null;
  error?: string;
};

export async function listPillars(db: Db, brandId: string): Promise<string[]> {
  const { data } = await db.from('brand_strategies').select('pillars').eq('brand_id', brandId).maybeSingle();
  return ((data?.pillars as string[] | undefined) ?? []).map((pillar) => String(pillar).trim()).filter(Boolean);
}

// Reads today's cached watch for each pillar without spending a search call.
export async function readPillarWatches(db: Db, brandId: string): Promise<PillarWatch[]> {
  const pillars = await listPillars(db, brandId);
  if (pillars.length === 0) {
    return [];
  }

  const keys = [...new Set(pillars.map((pillar) => pillar.toLowerCase()))];
  const { data } = await db
    .from('research_results')
    .select('topic, results, expires_at')
    .eq('brand_id', brandId)
    .in('topic', keys)
    .gt('expires_at', new Date().toISOString());
  const byTopic = new Map(
    ((data ?? []) as { topic: string; results: WebResult[]; expires_at: string }[]).map((row) => [row.topic, row]),
  );

  return pillars.map((pillar) => {
    const row = byTopic.get(pillar.toLowerCase());
    return {
      pillar,
      results: row ? row.results : [],
      expiresAt: row ? row.expires_at : null,
    };
  });
}

// One query per pillar per day. The day cache in searchTopic is the limit:
// a second run on the same day reads the cache and spends no search credit.
export async function runPillarWatch(
  db: Db,
  brandId: string,
  maxResults = 5,
): Promise<{ watches: PillarWatch[]; searched: number; cached: number; error?: string }> {
  const pillars = await listPillars(db, brandId);
  if (pillars.length === 0) {
    return { watches: [], searched: 0, cached: 0, error: 'Add at least one content pillar in Strategy first.' };
  }

  const watches: PillarWatch[] = [];
  let searched = 0;
  let cached = 0;
  let firstError: string | undefined;

  for (const pillar of pillars) {
    const outcome = await searchTopic(db, brandId, pillar, maxResults);
    if (outcome.error) {
      firstError = firstError ?? outcome.error;
    } else if (outcome.cached) {
      cached += 1;
    } else {
      searched += 1;
    }
    watches.push({ pillar, results: outcome.results, expiresAt: null, error: outcome.error });
  }

  return { watches, searched, cached, error: searched === 0 && cached === 0 ? firstError : undefined };
}

export async function listPeople(db: Db, brandId: string, limit = 50): Promise<PersonRow[]> {
  const { data } = await db
    .from('people')
    .select('id, name, handle, platform, profile_url, source_url, reason, topic, created_at')
    .eq('brand_id', brandId)
    .order('created_at', { ascending: false })
    .limit(limit);

  const rows = (data ?? []) as Omit<PersonRow, 'stage' | 'next_step' | 'last_touch_at'>[];
  if (rows.length === 0) {
    return [];
  }

  const { data: relationData } = await db
    .from('relationships')
    .select('person_id, stage, next_step, last_touch_at')
    .eq('brand_id', brandId)
    .in(
      'person_id',
      rows.map((row) => row.id),
    );
  const byPerson = new Map(
    (
      (relationData ?? []) as {
        person_id: string;
        stage: RelationshipStage;
        next_step: string | null;
        last_touch_at: string | null;
      }[]
    ).map((row) => [row.person_id, row]),
  );

  return rows.map((row) => {
    const relation = byPerson.get(row.id);
    return {
      ...row,
      stage: relation?.stage ?? 'found',
      next_step: relation?.next_step ?? null,
      last_touch_at: relation?.last_touch_at ?? null,
    };
  });
}

// Saves the stage and next step for a saved person. One relationship row per
// brand and person; a new save updates the same row.
export async function savePersonStage(
  db: Db,
  brandId: string,
  personId: string,
  input: { stage: RelationshipStage; nextStep?: string | null },
): Promise<{ error?: string }> {
  if (!relationshipStages.includes(input.stage)) {
    return { error: 'Choose a valid stage.' };
  }

  const { data: person } = await db
    .from('people')
    .select('id')
    .eq('id', personId)
    .eq('brand_id', brandId)
    .maybeSingle();
  if (!person) {
    return { error: 'Person not found.' };
  }

  const nextStep = (input.nextStep ?? '').trim().slice(0, 200) || null;
  const { error } = await db.from('relationships').upsert(
    {
      brand_id: brandId,
      person_id: personId,
      stage: input.stage,
      next_step: nextStep,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'brand_id,person_id' },
  );

  if (error) {
    return { error: error.message };
  }
  return {};
}

// Finds people who talk about the topic and saves a shortlist. Every saved row
// keeps the profile URL and the snippet that explains why it is there.
export async function findPeople(
  db: Db,
  brandId: string,
  topic: string,
): Promise<{ saved: PersonRow[]; skipped: number; ignored: number; error?: string }> {
  const key = topic.trim().toLowerCase();
  if (key.length < 3) {
    return { saved: [], skipped: 0, ignored: 0, error: 'Use at least 3 characters.' };
  }

  const first = await tavilySearch(`${topic} people to follow`, {
    maxResults: 12,
    includeDomains: ['x.com', 'linkedin.com'],
  });
  if (first.error) {
    return { saved: [], skipped: 0, ignored: 0, error: first.error };
  }

  const firstScreen = await screenResults(db, brandId, 'people', first.results);
  let ignored = firstScreen.ignored;
  const candidates = peopleFromResults(firstScreen.safe);

  // X profiles rarely surface in a general search. A second look on LinkedIn
  // fills the shortlist with real people pages.
  if (candidates.length < 5) {
    const second = await tavilySearch(`${topic} expert LinkedIn profile`, {
      maxResults: 12,
      includeDomains: ['linkedin.com'],
    });
    if (!second.error) {
      const secondScreen = await screenResults(db, brandId, 'people', second.results);
      ignored += secondScreen.ignored;
      const seen = new Set(candidates.map((candidate) => candidate.profileUrl));
      for (const candidate of peopleFromResults(secondScreen.safe)) {
        if (!seen.has(candidate.profileUrl)) {
          seen.add(candidate.profileUrl);
          candidates.push(candidate);
        }
      }
    }
  }

  if (candidates.length === 0) {
    return { saved: [], skipped: 0, ignored, error: undefined };
  }

  const { data: existingData } = await db
    .from('people')
    .select('profile_url')
    .eq('brand_id', brandId)
    .not('profile_url', 'is', null);
  const existing = new Set(((existingData ?? []) as { profile_url: string }[]).map((row) => row.profile_url));

  const rows = candidates
    .filter((candidate) => !existing.has(candidate.profileUrl))
    .slice(0, 8)
    .map((candidate) => ({
      brand_id: brandId,
      name: candidate.name,
      handle: candidate.handle,
      platform: candidate.platform,
      profile_url: candidate.profileUrl,
      source_url: candidate.profileUrl,
      reason: cleanSnippet(candidate.reason),
      topic: key,
    }));

  if (rows.length === 0) {
    return { saved: [], skipped: candidates.length, ignored, error: undefined };
  }

  const { data: inserted, error: insertError } = await db
    .from('people')
    .insert(rows)
    .select('id, name, handle, platform, profile_url, source_url, reason, topic, created_at');

  if (insertError) {
    return { saved: [], skipped: 0, ignored, error: insertError.message };
  }

  return { saved: (inserted ?? []) as PersonRow[], skipped: candidates.length - rows.length, ignored };
}

export type FollowUp = PersonRow & { days_since: number; reason_due: string };

// A person with no touch for 10 days comes back on the list. A dormant person
// stays off it until someone changes the stage.
export async function listFollowUps(
  db: Db,
  brandId: string,
  options: { days?: number; now?: Date } = {},
): Promise<FollowUp[]> {
  const days = options.days ?? 10;
  const now = options.now ?? new Date();
  const people = await listPeople(db, brandId, 200);

  return people
    .flatMap((person) => {
      if (person.stage === 'dormant') {
        return [];
      }
      const anchor = person.last_touch_at ?? person.created_at;
      const since = Math.floor((now.getTime() - new Date(anchor).getTime()) / DAY_MS);
      if (since < days) {
        return [];
      }
      return [
        {
          ...person,
          days_since: since,
          reason_due: person.last_touch_at
            ? `No touch for ${since} days.`
            : `Saved ${since} days ago and never touched.`,
        },
      ];
    })
    .sort((a, b) => b.days_since - a.days_since);
}

// Logs one touch and moves a new person to contacted. The follow-up clock
// starts again from this time.
export async function logTouch(
  db: Db,
  brandId: string,
  personId: string,
  now = new Date(),
): Promise<{ error?: string }> {
  const { data: person } = await db
    .from('people')
    .select('id')
    .eq('id', personId)
    .eq('brand_id', brandId)
    .maybeSingle();
  if (!person) {
    return { error: 'Person not found.' };
  }

  const { data: relation } = await db
    .from('relationships')
    .select('stage')
    .eq('brand_id', brandId)
    .eq('person_id', personId)
    .maybeSingle();

  const { error } = await db.from('relationships').upsert(
    {
      brand_id: brandId,
      person_id: personId,
      stage: (relation?.stage as string | undefined) ?? 'contacted',
      last_touch_at: now.toISOString(),
      updated_at: now.toISOString(),
    },
    { onConflict: 'brand_id,person_id' },
  );
  return error ? { error: error.message } : {};
}

export const opportunityStatuses = ['open', 'pursuing', 'won', 'lost', 'archived'] as const;
export type OpportunityStatus = (typeof opportunityStatuses)[number];

export type OpportunityRow = {
  id: string;
  title: string;
  source_url: string | null;
  reason: string | null;
  pillar: string | null;
  status: OpportunityStatus;
  created_at: string;
};

export async function listOpportunities(db: Db, brandId: string, limit = 50): Promise<OpportunityRow[]> {
  const { data } = await db
    .from('opportunities')
    .select('id, title, source_url, reason, pillar, status, created_at')
    .eq('brand_id', brandId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as OpportunityRow[];
}

// An opportunity needs a real source and a reason. A title alone is not
// enough, so the list never fills with guesses.
export async function saveOpportunity(
  db: Db,
  brandId: string,
  input: { title: string; sourceUrl: string; reason: string; pillar?: string | null },
): Promise<{ row?: OpportunityRow; error?: string }> {
  const title = input.title.trim();
  const reason = input.reason.trim();
  const sourceUrl = input.sourceUrl.trim();

  if (title.length < 4) {
    return { error: 'Use at least 4 characters for the title.' };
  }
  if (reason.length < 8) {
    return { error: 'Write at least 8 characters on why it fits.' };
  }
  try {
    const url = new URL(sourceUrl);
    if (!['http:', 'https:'].includes(url.protocol)) {
      return { error: 'Use an http or https source link.' };
    }
  } catch {
    return { error: 'Use a full source link, including https://.' };
  }

  const { data, error } = await db
    .from('opportunities')
    .insert({
      brand_id: brandId,
      title: title.slice(0, 160),
      source_url: sourceUrl,
      reason: reason.slice(0, 400),
      pillar: input.pillar?.trim().slice(0, 80) || null,
      status: 'open',
    })
    .select('id, title, source_url, reason, pillar, status, created_at')
    .single();
  if (error || !data) {
    return { error: error?.message ?? 'Could not save the opportunity.' };
  }

  await writeAudit({
    brand_id: brandId,
    action: 'opportunity_saved',
    target: data.id as string,
    metadata: { pillar: input.pillar ?? null },
  });
  return { row: data as OpportunityRow };
}

export async function setOpportunityStatus(
  db: Db,
  brandId: string,
  opportunityId: string,
  status: OpportunityStatus,
): Promise<{ error?: string }> {
  if (!opportunityStatuses.includes(status)) {
    return { error: 'Choose a valid status.' };
  }
  const { error } = await db
    .from('opportunities')
    .update({ status })
    .eq('id', opportunityId)
    .eq('brand_id', brandId);
  return error ? { error: error.message } : {};
}
