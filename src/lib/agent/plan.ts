export type TaskKind = 'post' | 'reply' | 'outreach' | 'research' | 'review';

export type PlanTaskDraft = {
  kind: TaskKind;
  title: string;
  brief: string;
  reason: string;
  platform: 'x' | 'linkedin' | null;
  dueAt: string;
};

export type PlanDraft = {
  summary: string;
  tasks: PlanTaskDraft[];
  source: 'strategy' | 'model';
};

export type PlanContext = {
  brandName: string;
  positioning: string | null;
  pillars: string[];
  cadence: 'light' | 'steady' | 'heavy';
  goal: { title: string; metric: string | null } | null;
  audiences: { name: string; description: string | null; keywords: string[] }[];
  claims: string[];
  voiceNotes: string | null;
  summary: string | null;
  avoidPillars: string[];
};

type Row = Record<string, unknown>;

export type SupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => Promise<{ data: Row | null; error: { message: string } | null }>;
        order: (
          column: string,
          options: { ascending: boolean },
        ) => Promise<{ data: Row[] | null; error: { message: string } | null }>;
        limit: (count: number) => Promise<{ data: Row[] | null; error: { message: string } | null }>;
      };
    };
  };
};

const postCountByCadence: Record<PlanContext['cadence'], number> = {
  light: 2,
  steady: 3,
  heavy: 5,
};

export function currentWeekStart(now = new Date()): string {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

export function weekLabel(weekStart: string): string {
  const start = new Date(`${weekStart}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const format = (date: Date) =>
    date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${format(start)} – ${format(end)}`;
}

export async function loadPlanContext(supabase: SupabaseLike, brandId: string): Promise<PlanContext> {
  const [brand, strategy, goals, audiences, claims, profile, lessons] = await Promise.all([
    supabase.from('brands').select('name').eq('id', brandId).maybeSingle(),
    supabase.from('brand_strategies').select('positioning, pillars, cadence').eq('brand_id', brandId).maybeSingle(),
    supabase.from('user_goals').select('title, metric, status').eq('brand_id', brandId).order('created_at', {
      ascending: false,
    }),
    supabase.from('audience_segments').select('name, description, keywords').eq('brand_id', brandId).order('created_at', {
      ascending: true,
    }),
    supabase
      .from('profile_claims')
      .select('claim, status')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: true }),
    supabase.from('professional_profiles').select('summary, voice_notes').eq('brand_id', brandId).maybeSingle(),
    supabase
      .from('memory_items')
      .select('content, kind, status')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false }),
  ]);

  const cadenceValue = (strategy.data?.cadence as { level?: string } | null)?.level;
  const cadence: PlanContext['cadence'] =
    cadenceValue === 'light' || cadenceValue === 'heavy' ? cadenceValue : 'steady';
  const activeGoal = (goals.data ?? []).find((row) => row.status === 'active');
  const avoidPillars = [
    ...new Set(
      ((lessons.data ?? []) as Row[])
        .filter((row) => row.kind === 'lesson' && row.status === 'active')
        .map((row) => String(row.content).match(/^Avoid the rejected topic:\s*(.+)$/i)?.[1]?.trim())
        .filter((topic): topic is string => Boolean(topic)),
    ),
  ].slice(0, 10);

  return {
    brandName: (brand.data?.name as string | undefined) ?? 'your brand',
    positioning: (strategy.data?.positioning as string | undefined) ?? null,
    pillars: ((strategy.data?.pillars as string[] | undefined) ?? []).filter(Boolean),
    cadence,
    goal: activeGoal ? { title: String(activeGoal.title), metric: (activeGoal.metric as string | null) ?? null } : null,
    audiences: (audiences.data ?? []).map((row) => ({
      name: String(row.name),
      description: (row.description as string | null) ?? null,
      keywords: (row.keywords as string[] | undefined) ?? [],
    })),
    claims: (claims.data ?? []).filter((row) => row.status === 'accepted').map((row) => String(row.claim)),
    voiceNotes: (profile.data?.voice_notes as string | undefined) ?? null,
    summary: (profile.data?.summary as string | undefined) ?? null,
    avoidPillars,
  };
}

function dayDate(weekStart: string, dayIndex: number): string {
  const date = new Date(`${weekStart}T09:00:00Z`);
  date.setUTCDate(date.getUTCDate() + dayIndex);
  return date.toISOString();
}

function short(text: string, limit: number): string {
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

// Builds the week from the rows the person saved: the active goal, the pillars,
// the cadence, the audiences and the accepted claims. No model key is needed and
// nothing is invented: every sentence points at a stored fact.
export function buildPlanFromStrategy(context: PlanContext, weekStart: string): PlanDraft {
  const posts = postCountByCadence[context.cadence];
  const avoid = context.avoidPillars.map((topic) => topic.toLowerCase());
  const isAvoided = (value: string) =>
    avoid.some((topic) => value.toLowerCase().includes(topic) || topic.includes(value.toLowerCase()));
  const savedPillars = context.pillars.filter((pillar) => !isAvoided(pillar));
  const fallbackPillars = [context.goal?.title ?? context.positioning ?? `${context.brandName}`].filter(
    (value): value is string => Boolean(value) && !isAvoided(value),
  );
  const pillars = savedPillars.length > 0 ? savedPillars : fallbackPillars.length > 0 ? fallbackPillars : [context.brandName];
  const audience = context.audiences[0] ?? null;
  const tasks: PlanTaskDraft[] = [];

  for (let index = 0; index < posts; index += 1) {
    const pillar = pillars[index % Math.max(pillars.length, 1)] ?? context.brandName;
    const platform: 'x' | 'linkedin' = index % 2 === 0 ? 'linkedin' : 'x';
    const limit = platform === 'x' ? 280 : 900;
    const claim = context.claims.length > 0 ? context.claims[index % context.claims.length] : null;
    const audienceLine = audience ? ` for ${audience.name}` : '';
    const claimLine = claim ? ` Use the accepted fact: "${short(claim, 140)}".` : ' Use only facts from your profile.';
    const voiceLine = context.voiceNotes
      ? ` Keep the voice note: ${short(context.voiceNotes, 120).replace(/[.\s]+$/, '')}.`
      : '';

    tasks.push({
      kind: 'post',
      title: short(`Write about ${pillar}${audienceLine}`, 120),
      brief: `Make one clear point about ${short(pillar, 90)}${audienceLine ? ` for ${audienceLine.trim()}` : ''}. Stay under ${limit} characters.${claimLine}${voiceLine}`,
      reason: context.goal
        ? `Moves the goal "${context.goal.title}" on ${platform === 'x' ? 'X' : 'LinkedIn'}.`
        : `Keeps the ${platform === 'x' ? 'X' : 'LinkedIn'} profile current on a topic you chose.`,
      platform,
      dueAt: dayDate(weekStart, index * 2),
    });
  }

  if (audience) {
    tasks.push({
      kind: 'reply',
      title: short(`Reply to a thread about ${audience.keywords[0] ?? audience.name}`, 120),
      brief: `Pick one live thread on X or LinkedIn about ${audience.name}. Write a reply that adds a fact from your profile. Persona keeps the draft until you approve it.`,
      reason: `Puts you in a conversation ${audience.name} already follows.`,
      platform: null,
      dueAt: dayDate(weekStart, 1),
    });

    tasks.push({
      kind: 'research',
      title: short(`Find three people in ${audience.name}`, 120),
      brief: `Look for three people who talk about ${audience.name}. Save the handle, the topic and one line on why they matter. Persona does not message anyone.`,
      reason: 'Small list for next week. Discovery stays manual until a search key is set.',
      platform: null,
      dueAt: dayDate(weekStart, 4),
    });
  }

  const summary = context.goal
    ? `${posts} posts${audience ? ', one reply and one research block' : ''} toward "${context.goal.title}" on ${
        audience ? audience.name : 'X and LinkedIn'
      }.`
    : `${posts} posts built from your saved pillars. Add one goal to give the week a direction.`;

  return { summary, tasks, source: 'strategy' };
}

type ModelTask = {
  kind?: string;
  title?: string;
  brief?: string;
  reason?: string;
  platform?: string | null;
  day?: number;
};

// Optional upgrade. When OPENROUTER_API_KEY exists, the same context goes to a
// model for sharper briefs. Any failure returns null and the caller keeps the
// strategy plan, so the page never shows an empty week or a fake one.
export async function buildPlanWithModel(context: PlanContext, weekStart: string): Promise<PlanDraft | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL_FAST;
  if (!apiKey || !model) {
    return null;
  }

  const posts = postCountByCadence[context.cadence];
  const prompt = [
    'You plan one week of professional content. Use only the facts below. Do not invent achievements, numbers or people.',
    `Brand: ${context.brandName}`,
    `Positioning: ${context.positioning ?? 'not set'}`,
    `Pillars: ${context.pillars.join(', ') || 'not set'}`,
    `Active goal: ${context.goal?.title ?? 'not set'}${context.goal?.metric ? ` (measure: ${context.goal.metric})` : ''}`,
    `Audience: ${context.audiences.map((item) => item.name).join(', ') || 'not set'}`,
    `Accepted facts: ${context.claims.join(' | ') || 'none'}`,
    `Avoid topics (do not plan a task on these): ${context.avoidPillars.join(', ') || 'none'}`,
    `Voice: ${context.voiceNotes ?? 'not set'}`,
    `Write exactly ${posts} post tasks, ${context.audiences.length > 0 ? 'one reply task and one research task' : 'no reply or research task'}.`,
    'Return JSON only: {"summary": string, "tasks": [{"kind": "post|reply|research", "title": string, "brief": string, "reason": string, "platform": "x|linkedin|null", "day": 0-4}]}',
  ].join('\n');

  try {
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
          { role: 'system', content: 'You write short, plain task briefs for a content planner. JSON only.' },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.4,
        max_tokens: 1200,
      }),
      signal: AbortSignal.timeout(45_000),
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = payload.choices?.[0]?.message?.content;
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as { summary?: string; tasks?: ModelTask[] };
    if (!Array.isArray(parsed.tasks) || parsed.tasks.length === 0) {
      return null;
    }

    const allowedKinds = new Set(['post', 'reply', 'outreach', 'research', 'review']);
    const tasks: PlanTaskDraft[] = parsed.tasks.slice(0, 7).flatMap((task, index) => {
      if (!task.title || !task.brief) {
        return [];
      }
      const kind = allowedKinds.has(task.kind ?? '') ? (task.kind as TaskKind) : 'post';
      const platform = task.platform === 'x' || task.platform === 'linkedin' ? task.platform : null;
      const day = typeof task.day === 'number' && task.day >= 0 && task.day <= 4 ? task.day : index * 2;
      return [
        {
          kind,
          title: short(task.title, 120),
          brief: short(task.brief, 600),
          reason: short(task.reason ?? 'Supports the saved goal.', 240),
          platform,
          dueAt: dayDate(weekStart, day),
        },
      ];
    });

    const allowed = tasks.filter(
      (task) =>
        !context.avoidPillars.some((topic) =>
          `${task.title} ${task.brief}`.toLowerCase().includes(topic.toLowerCase()),
        ),
    );
    if (allowed.length === 0) {
      return null;
    }

    return { summary: short(parsed.summary ?? 'The week ahead.', 400), tasks: allowed, source: 'model' };
  } catch {
    return null;
  }
}

export async function buildPlan(context: PlanContext, weekStart: string): Promise<PlanDraft> {
  const withModel = await buildPlanWithModel(context, weekStart);
  return withModel ?? buildPlanFromStrategy(context, weekStart);
}
