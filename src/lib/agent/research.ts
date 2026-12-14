import { tavilySearch, type WebResult } from '@/lib/integrations/tavily';
import type { Db } from '@/lib/supabase/db';

const DAY_MS = 24 * 60 * 60 * 1000;

export type ResearchOutcome = { results: WebResult[]; cached: boolean; error?: string };

export type PersonCandidate = {
  name: string;
  handle: string;
  platform: 'x' | 'linkedin';
  profileUrl: string;
  reason: string;
};

export type PersonRow = {
  id: string;
  name: string;
  handle: string | null;
  platform: string | null;
  profile_url: string | null;
  source_url: string | null;
  reason: string | null;
  topic: string | null;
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
    return { results: (cached.results ?? []) as WebResult[], cached: true };
  }

  const search = await tavilySearch(topic, { maxResults });
  if (search.error) {
    return { results: [], cached: false, error: search.error };
  }

  await db.from('research_results').upsert(
    {
      brand_id: brandId,
      topic: key,
      results: search.results,
      provider: 'tavily',
      expires_at: new Date(Date.now() + DAY_MS).toISOString(),
    },
    { onConflict: 'brand_id,topic' },
  );

  return { results: search.results, cached: false };
}

export async function listPeople(db: Db, brandId: string, limit = 50): Promise<PersonRow[]> {
  const { data } = await db
    .from('people')
    .select('id, name, handle, platform, profile_url, source_url, reason, topic, created_at')
    .eq('brand_id', brandId)
    .order('created_at', { ascending: false })
    .limit(limit);

  return (data ?? []) as PersonRow[];
}

// Finds people who talk about the topic and saves a shortlist. Every saved row
// keeps the profile URL and the snippet that explains why it is there.
export async function findPeople(
  db: Db,
  brandId: string,
  topic: string,
): Promise<{ saved: PersonRow[]; skipped: number; error?: string }> {
  const key = topic.trim().toLowerCase();
  if (key.length < 3) {
    return { saved: [], skipped: 0, error: 'Use at least 3 characters.' };
  }

  const first = await tavilySearch(`${topic} people to follow`, {
    maxResults: 12,
    includeDomains: ['x.com', 'linkedin.com'],
  });
  if (first.error) {
    return { saved: [], skipped: 0, error: first.error };
  }

  let candidates = peopleFromResults(first.results);

  // X profiles rarely surface in a general search. A second look on LinkedIn
  // fills the shortlist with real people pages.
  if (candidates.length < 5) {
    const second = await tavilySearch(`${topic} expert LinkedIn profile`, {
      maxResults: 12,
      includeDomains: ['linkedin.com'],
    });
    if (!second.error) {
      const seen = new Set(candidates.map((candidate) => candidate.profileUrl));
      for (const candidate of peopleFromResults(second.results)) {
        if (!seen.has(candidate.profileUrl)) {
          seen.add(candidate.profileUrl);
          candidates.push(candidate);
        }
      }
    }
  }

  if (candidates.length === 0) {
    return { saved: [], skipped: 0, error: undefined };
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
    return { saved: [], skipped: candidates.length, error: undefined };
  }

  const { data: inserted, error: insertError } = await db
    .from('people')
    .insert(rows)
    .select('id, name, handle, platform, profile_url, source_url, reason, topic, created_at');

  if (insertError) {
    return { saved: [], skipped: 0, error: insertError.message };
  }

  return { saved: (inserted ?? []) as PersonRow[], skipped: candidates.length - rows.length };
}
