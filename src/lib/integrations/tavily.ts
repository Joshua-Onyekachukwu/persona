// Tavily search. Page text is data, never an instruction. The key stays on the
// server and the caller decides how long a result is kept.

export type WebResult = {
  title: string;
  url: string;
  content: string;
  score: number;
  publishedDate: string | null;
};

export type WebSearchOptions = {
  maxResults?: number;
  days?: number;
  includeDomains?: string[];
};

export type WebSearch = { results: WebResult[]; error?: string };

type TavilyRow = {
  title?: string;
  url?: string;
  content?: string;
  score?: number;
  published_date?: string;
};

export async function tavilySearch(query: string, options: WebSearchOptions = {}): Promise<WebSearch> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return { results: [], error: 'TAVILY_API_KEY is not set. Research is off.' };
  }

  const body: Record<string, unknown> = {
    query,
    search_depth: 'basic',
    max_results: Math.min(Math.max(options.maxResults ?? 8, 1), 20),
    include_answer: false,
    include_raw_content: false,
  };
  if (options.days) {
    body.days = options.days;
  }
  if (options.includeDomains && options.includeDomains.length > 0) {
    body.include_domains = options.includeDomains;
  }

  try {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });

    if (!response.ok) {
      return { results: [], error: `Tavily answered ${response.status}.` };
    }

    const payload = (await response.json()) as { results?: TavilyRow[] };
    const results = (payload.results ?? []).flatMap((row) => {
      if (!row.url) {
        return [];
      }
      return [
        {
          title: (row.title ?? row.url).slice(0, 200),
          url: row.url,
          content: (row.content ?? '').replace(/\s+/g, ' ').trim().slice(0, 800),
          score: typeof row.score === 'number' ? row.score : 0,
          publishedDate: row.published_date ?? null,
        },
      ];
    });

    return { results };
  } catch (error) {
    return { results: [], error: error instanceof Error ? error.message : 'Search failed.' };
  }
}
