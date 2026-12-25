// Reads public links for the onboarding profile assistant. Page text is data,
// never an instruction. Private and local network addresses are refused so a
// link cannot make the server read internal services. LinkedIn and X block
// automated page reads and do not allow scraping, so those links are saved
// without being fetched.

import type { LookupAddress } from 'node:dns';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export type ProfileLinkKind = 'github' | 'web' | 'link';
export type ProfileLinkStatus = 'ok' | 'skipped' | 'failed';

export type FetchedProfileLink = {
  url: string;
  title: string;
  kind: ProfileLinkKind;
  text: string;
  facts: string[];
  status: ProfileLinkStatus;
  reason?: string;
};

export type ProfileLinkOptions = {
  fetchImpl?: typeof fetch;
  githubApiBase?: string;
  allowPrivateHosts?: boolean;
  timeoutMs?: number;
  totalBudgetMs?: number;
};

const MAX_LINKS = 5;
const MAX_READ_CHARS = 500_000;
const MAX_SOURCE_TEXT = 9000;
const TIMEOUT_MS = 8_000;
// One shared deadline for every link, redirect and GitHub call. The onboarding
// server action also calls the model and writes rows, so link reading must stop
// well before the Vercel function limit and return what it has.
const TOTAL_BUDGET_MS = 15_000;
const MIN_REQUEST_MS = 250;

function timeoutError(): Error {
  const error = new Error('The request timed out.');
  error.name = 'TimeoutError';
  return error;
}

function requestTimeout(timeoutMs: number, deadline: number): number | null {
  const left = Math.min(timeoutMs, deadline - Date.now());
  return left >= MIN_REQUEST_MS ? Math.floor(left) : null;
}

async function lookupWithTimeout(host: string, timeoutMs: number, deadline: number): Promise<LookupAddress[]> {
  const left = requestTimeout(timeoutMs, deadline);
  if (left === null) {
    throw timeoutError();
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      lookup(host, { all: true, verbatim: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(timeoutError()), left);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

const GITHUB_RESERVED = new Set([
  'about',
  'account',
  'apps',
  'blog',
  'business',
  'codespaces',
  'collections',
  'contact',
  'customer-stories',
  'dashboard',
  'enterprise',
  'events',
  'explore',
  'features',
  'issues',
  'join',
  'login',
  'logout',
  'marketplace',
  'mobile',
  'new',
  'notifications',
  'organizations',
  'orgs',
  'packages',
  'pricing',
  'pulls',
  'readme',
  'search',
  'security',
  'sessions',
  'settings',
  'signup',
  'site',
  'solutions',
  'sponsors',
  'team',
  'topics',
  'trending',
  'watching',
]);

const READ_BLOCKED: { pattern: RegExp; name: string }[] = [
  { pattern: /(^|\.)linkedin\.com$/i, name: 'LinkedIn' },
  { pattern: /(^|\.)(x|twitter)\.com$/i, name: 'X' },
  { pattern: /(^|\.)instagram\.com$/i, name: 'Instagram' },
  { pattern: /(^|\.)facebook\.com$/i, name: 'Facebook' },
  { pattern: /(^|\.)tiktok\.com$/i, name: 'TikTok' },
];

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '').toLowerCase() || url;
  } catch {
    return url;
  }
}

function clipLine(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

function isPrivateAddress(address: string): boolean {
  const value = address.toLowerCase().replace(/^\[|\]$/g, '');
  if (value.includes(':')) {
    if (value === '::' || value === '::1') {
      return true;
    }
    const mapped = value.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) {
      return isPrivateAddress(mapped[1]);
    }
    if (/^fe[89ab][0-9a-f]:/.test(value) || /^f[cd][0-9a-f]{2}:/.test(value) || /^ff[0-9a-f]{2}:/.test(value)) {
      return true;
    }
    if (value.startsWith('2001:db8:')) {
      return true;
    }
    return false;
  }
  const parts = value.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) {return true;}
  if (a === 100 && b >= 64 && b <= 127) {return true;}
  if (a === 169 && b === 254) {return true;}
  if (a === 172 && b >= 16 && b <= 31) {return true;}
  if (a === 192 && b === 168) {return true;}
  if (a === 192 && b === 0 && (c === 0 || c === 2)) {return true;}
  if (a === 192 && b === 0 && c === 10) {return true;}
  if (a === 198 && (b === 18 || b === 19)) {return true;}
  if (a === 198 && b === 51 && c === 100) {return true;}
  if (a === 203 && b === 0 && c === 113) {return true;}
  return false;
}

async function checkPublicUrl(
  url: URL,
  allowPrivateHosts: boolean,
  timeoutMs: number,
  deadline: number,
): Promise<string | null> {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return 'Only http and https links are accepted.';
  }
  if (allowPrivateHosts) {
    return null;
  }
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) {
    return 'Local network addresses are not accepted.';
  }
  if (isIP(host)) {
    return 'IP address links are not accepted.';
  }
  try {
    const rows = await lookupWithTimeout(host, timeoutMs, deadline);
    if (rows.length === 0) {
      return 'The link host could not be found.';
    }
    if (rows.some((row) => isPrivateAddress(row.address))) {
      return 'Local network addresses are not accepted.';
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return 'The link host did not answer in time.';
    }
    return 'The link host could not be found.';
  }
  return null;
}

async function safeFetch(
  start: URL,
  options: ProfileLinkOptions,
  headers: Record<string, string>,
  deadline: number,
): Promise<{ response: Response; url: URL } | { error: string }> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const allowPrivate = options.allowPrivateHosts === true;
  const timeout = options.timeoutMs ?? TIMEOUT_MS;
  let current = start;

  for (let hop = 0; hop < 4; hop += 1) {
    const blocked = await checkPublicUrl(current, allowPrivate, timeout, deadline);
    if (blocked) {
      return { error: blocked };
    }
    const left = requestTimeout(timeout, deadline);
    if (left === null) {
      return { error: 'The page did not answer in time.' };
    }
    const response = await fetchImpl(current.toString(), {
      method: 'GET',
      redirect: 'manual',
      headers,
      signal: AbortSignal.timeout(left),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        return { error: `The page answered ${response.status} without a new address.` };
      }
      let next: URL;
      try {
        next = new URL(location, current);
      } catch {
        return { error: 'The page sent an invalid redirect.' };
      }
      current = next;
      continue;
    }
    return { response, url: current };
  }
  return { error: 'The page redirected too many times.' };
}

async function readCapped(response: Response): Promise<string> {
  const contentLength = Number(response.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_READ_CHARS * 2) {
    return '';
  }
  if (!response.body) {
    return '';
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let out = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {break;}
    if (!value) {continue;}
    total += value.byteLength;
    out += decoder.decode(value, { stream: true });
    if (total >= MAX_READ_CHARS) {
      await reader.cancel().catch(() => undefined);
      break;
    }
  }
  out += decoder.decode();
  return out.slice(0, MAX_READ_CHARS);
}

function decodeEntities(text: string): string {
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const isHex = code[1]?.toLowerCase() === 'x';
      const point = isHex ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : ' ';
    }
    return named[code.toLowerCase()] ?? match;
  });
}

function extractPageText(html: string): { title: string; description: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? clipLine(decodeEntities(titleMatch[1].replace(/<[^>]+>/g, ' ')), 150) : '';
  const metaMatch = html.match(
    /<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]*content=["']([^"']+)["']/i,
  );
  const description = metaMatch ? clipLine(decodeEntities(metaMatch[1]), 300) : '';
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template|iframe|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/section|\/article|\/tr|\/td|\/blockquote)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  const text = decodeEntities(cleaned)
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
  return { title, description, text };
}

function githubUserFromUrl(url: URL): string | null {
  if (!/^(www\.)?github\.com$/i.test(url.hostname)) {
    return null;
  }
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length === 0 || parts.length > 2) {
    return null;
  }
  const first = parts[0];
  if (GITHUB_RESERVED.has(first.toLowerCase())) {
    return null;
  }
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(first)) {
    return null;
  }
  return first;
}

type GitHubUser = {
  login?: string;
  name?: string | null;
  bio?: string | null;
  company?: string | null;
  location?: string | null;
  blog?: string | null;
  public_repos?: number;
  followers?: number;
  html_url?: string;
};

type GitHubRepo = {
  name?: string;
  description?: string | null;
  language?: string | null;
  html_url?: string;
  fork?: boolean;
  topics?: string[];
  stargazers_count?: number;
};

async function fetchGitHubProfile(
  url: string,
  username: string,
  options: ProfileLinkOptions,
  deadline: number,
): Promise<FetchedProfileLink> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeout = options.timeoutMs ?? TIMEOUT_MS;
  const apiBase = (options.githubApiBase ?? 'https://api.github.com').replace(/\/$/, '');
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Persona',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const userLeft = requestTimeout(timeout, deadline);
    if (userLeft === null) {
      return {
        url,
        title: `GitHub @${username}`,
        kind: 'github',
        text: '',
        facts: [],
        status: 'failed',
        reason: 'GitHub did not answer in time.',
      };
    }
    const userResponse = await fetchImpl(`${apiBase}/users/${encodeURIComponent(username)}`, {
      headers,
      signal: AbortSignal.timeout(userLeft),
    });
    if (userResponse.status === 404) {
      return {
        url,
        title: `GitHub @${username}`,
        kind: 'github',
        text: '',
        facts: [],
        status: 'failed',
        reason: `GitHub user @${username} was not found.`,
      };
    }
    if (!userResponse.ok) {
      return {
        url,
        title: `GitHub @${username}`,
        kind: 'github',
        text: '',
        facts: [],
        status: 'failed',
        reason: `GitHub answered ${userResponse.status} for @${username}.`,
      };
    }
    const user = (await userResponse.json()) as GitHubUser;
    let repos: GitHubRepo[] = [];
    const repoLeft = requestTimeout(timeout, deadline);
    if (repoLeft !== null) {
      try {
        const repoResponse = await fetchImpl(
          `${apiBase}/users/${encodeURIComponent(username)}/repos?per_page=8&sort=updated&type=owner`,
          { headers, signal: AbortSignal.timeout(repoLeft) },
        );
        if (repoResponse.ok) {
          const parsed = (await repoResponse.json()) as unknown;
          if (Array.isArray(parsed)) {
            repos = (parsed as GitHubRepo[]).filter((repo) => repo && !repo.fork && repo.name).slice(0, 6);
          }
        }
      } catch {
        // The profile still counts when the repository list fails or runs out of time.
      }
    }

    const login = user.login || username;
    const displayName = clipLine(user.name ?? '', 120);
    const bio = clipLine(user.bio ?? '', 300);
    const company = clipLine(user.company ?? '', 120);
    const location = clipLine(user.location ?? '', 120);
    const blog = clipLine(user.blog ?? '', 200);
    const lines: string[] = [`GitHub profile: @${login}${displayName ? ` (${displayName})` : ''}`];
    if (bio) {lines.push(`Bio: ${bio}`);}
    if (company) {lines.push(`Company: ${company}`);}
    if (location) {lines.push(`Location: ${location}`);}
    if (blog) {lines.push(`Website: ${blog}`);}
    if (typeof user.public_repos === 'number') {lines.push(`Public repositories: ${user.public_repos}`);}
    if (typeof user.followers === 'number') {lines.push(`Followers: ${user.followers}`);}

    const facts: string[] = [];
    if (bio.length >= 8) {
      facts.push(bio);
    }
    if (displayName && bio) {
      facts.push(`GitHub profile: ${displayName} (@${login}) — ${bio}`);
    }
    for (const repo of repos) {
      const description = clipLine(repo.description ?? '', 200);
      const language = clipLine(repo.language ?? '', 40);
      const stars = typeof repo.stargazers_count === 'number' && repo.stargazers_count > 0 ? `, ${repo.stargazers_count} star(s)` : '';
      const topics = (repo.topics ?? []).slice(0, 5).join(', ');
      const detail = [description, language, topics].filter(Boolean).join(' · ');
      lines.push(
        `Repository ${repo.name}${detail ? `: ${detail}` : ''}${stars}${repo.html_url ? ` (${repo.html_url})` : ''}`,
      );
      facts.push(
        `Maintains the public GitHub repository ${repo.name}${language ? ` (${language})` : ''}${description ? ` — ${description}` : ''}.`,
      );
      if (facts.length >= 6) {
        break;
      }
    }

    const text = lines.join('\n').slice(0, MAX_SOURCE_TEXT);
    return {
      url,
      title: clipLine(`GitHub: @${login}${displayName ? ` (${displayName})` : ''}`, 150),
      kind: 'github',
      text,
      facts: facts.slice(0, 6),
      status: 'ok',
    };
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return {
      url,
      title: `GitHub @${username}`,
      kind: 'github',
      text: '',
      facts: [],
      status: 'failed',
      reason: timedOut ? 'GitHub did not answer in time.' : 'GitHub could not be reached.',
    };
  }
}

async function fetchOne(url: string, options: ProfileLinkOptions, deadline: number): Promise<FetchedProfileLink> {
  const host = hostnameOf(url);
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { url, title: host, kind: 'link', text: '', facts: [], status: 'failed', reason: 'This is not a valid link.' };
  }

  const blockedPlatform = READ_BLOCKED.find((item) => item.pattern.test(parsed.hostname));
  if (blockedPlatform) {
    return {
      url,
      title: host,
      kind: 'link',
      text: '',
      facts: [],
      status: 'skipped',
      reason: `${blockedPlatform.name} does not allow automatic page reads. The link is saved; add any details you want above.`,
    };
  }

  const githubUser = githubUserFromUrl(parsed);
  if (githubUser) {
    return fetchGitHubProfile(url, githubUser, options, deadline);
  }

  try {
    const result = await safeFetch(
      parsed,
      options,
      {
        'User-Agent': 'PersonaProfileReader/1.0',
        Accept: 'text/html, application/xhtml+xml, text/plain;q=0.9',
      },
      deadline,
    );
    if ('error' in result) {
      return { url, title: host, kind: 'web', text: '', facts: [], status: 'failed', reason: result.error };
    }
    const { response, url: finalUrl } = result;
    if (!response.ok) {
      return {
        url,
        title: host,
        kind: 'web',
        text: '',
        facts: [],
        status: 'failed',
        reason: `The page answered ${response.status}.`,
      };
    }
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    if (contentType && !/(text\/html|application\/xhtml\+xml|text\/plain|text\/xml)/.test(contentType)) {
      return {
        url,
        title: host,
        kind: 'web',
        text: '',
        facts: [],
        status: 'failed',
        reason: 'The link is not a text page.',
      };
    }
    const body = await readCapped(response);
    const { title, description, text } = extractPageText(body);
    const joined = [description, text].filter(Boolean).join('\n');
    if (joined.replace(/\s+/g, ' ').trim().length < 60) {
      return {
        url,
        title: title || hostnameOf(finalUrl.toString()),
        kind: 'web',
        text: '',
        facts: [],
        status: 'failed',
        reason: 'The page gave no readable text. It may need JavaScript.',
      };
    }
    return {
      url,
      title: title || hostnameOf(finalUrl.toString()),
      kind: 'web',
      text: joined.slice(0, MAX_SOURCE_TEXT),
      facts: [],
      status: 'ok',
    };
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return {
      url,
      title: host,
      kind: 'web',
      text: '',
      facts: [],
      status: 'failed',
      reason: timedOut ? 'The page did not answer in time.' : 'The page could not be reached.',
    };
  }
}

export async function fetchProfileLinks(urls: string[], options: ProfileLinkOptions = {}): Promise<FetchedProfileLink[]> {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const url of urls) {
    if (!seen.has(url)) {
      seen.add(url);
      unique.push(url);
    }
    if (unique.length >= MAX_LINKS) {break;}
  }
  const budget = Math.max(500, options.totalBudgetMs ?? TOTAL_BUDGET_MS);
  const deadline = Date.now() + budget;
  return Promise.all(unique.map((url) => fetchOne(url, options, deadline)));
}
