import { getSettings, localParts } from '@/lib/agent/autonomy';
import { writeAudit } from '@/lib/agent/audit';
import { notify } from '@/lib/agent/notifications';
import { listFollowUps } from '@/lib/agent/research';
import { saveStrategyVersioned } from '@/lib/agent/strategy';
import type { Db } from '@/lib/supabase/db';

export type ReportKind = 'daily' | 'weekly' | 'monthly';

export type ReportRow = {
  id: string;
  brand_id: string;
  kind: ReportKind;
  period_start: string;
  body: Record<string, unknown>;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DailyLineBody = {
  date: string;
  lines: string[];
  counts: { published: number; handoff: number; waiting: number; approved: number; rejected: number; people: number; stopped: number };
};

export type WeeklyReviewBody = {
  weekStart: string;
  generatedAt: string;
  goal: { title: string; metric: string | null; publishedThisWeek: number; targetPosts: number } | null;
  reach: { hasData: boolean; views: number; likes: number; replies: number; reposts: number };
  relationships: { newThisWeek: number; followUpsDue: number; touchedThisWeek: number };
  content: { published: number; handoff: number; waiting: number; rejected: number };
  worked: { title: string; detail: string }[];
  didNot: { title: string; detail: string }[];
  lessons: string[];
  opportunities: { title: string; reason: string | null }[];
  decisions: string[];
  nextWeek: { title: string; reason: string | null; due: string | null }[];
  lines: string[];
};

export type MonthlyCheckBody = {
  periodStart: string;
  generatedAt: string;
  evidence: string[];
  audiences: string[];
  pillars: { pillar: string; approved: number; rejected: number; planTasks: number }[];
  recommendation: {
    kind: 'keep' | 'change';
    summary: string;
    change?: { removePillars?: string[] };
  };
  stats: { approved: number; rejected: number; published: number };
};

const DAY_MS = 24 * 60 * 60 * 1000;
const cadencePosts: Record<string, number> = { light: 2, steady: 3, heavy: 5 };

function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function addDays(value: string, days: number): string {
  const date = parseDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function mondayOf(value: string): string {
  const date = parseDate(value);
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

export function monthStartOf(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

function startIso(date: string): string {
  return `${date}T00:00:00.000Z`;
}

function endIso(date: string): string {
  return `${addDays(date, 1)}T00:00:00.000Z`;
}

function short(value: string, limit = 90): string {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1)}…`;
}

async function upsertReport(
  db: Db,
  brandId: string,
  kind: ReportKind,
  periodStart: string,
  body: Record<string, unknown>,
): Promise<{ report?: ReportRow; error?: string }> {
  const { data, error } = await db
    .from('reports')
    .upsert({ brand_id: brandId, kind, period_start: periodStart, body }, { onConflict: 'brand_id,kind,period_start' })
    .select('*')
    .single();
  if (error || !data) {
    return { error: error?.message ?? 'Could not save the report.' };
  }
  return { report: data as ReportRow };
}

async function countRows(
  db: Db,
  table: string,
  brandId: string,
  apply: (query: any) => any,
): Promise<number> {
  const { count } = await apply(db.from(table).select('id', { count: 'exact', head: true }).eq('brand_id', brandId));
  return count ?? 0;
}

// The daily line is short and factual. A quiet day says so.
export async function buildDailyLine(
  db: Db,
  brandId: string,
  now = new Date(),
): Promise<{ report?: ReportRow; body?: DailyLineBody; error?: string }> {
  const settings = await getSettings(db, brandId);
  const date = localParts(now, settings.timezone).date;
  const start = startIso(date);
  const end = endIso(date);

  const [published, handoff, waiting, decisions, people, stopped] = await Promise.all([
    countRows(db, 'content_items', brandId, (query) =>
      query.eq('status', 'published').gte('published_at', start).lt('published_at', end),
    ),
    countRows(db, 'content_items', brandId, (query) =>
      query.eq('status', 'handoff').gte('updated_at', start).lt('updated_at', end),
    ),
    countRows(db, 'content_items', brandId, (query) => query.in('status', ['draft', 'in_review'])),
    db
      .from('approval_decisions')
      .select('decision')
      .eq('brand_id', brandId)
      .gte('decided_at', start)
      .lt('decided_at', end),
    countRows(db, 'people', brandId, (query) => query.gte('created_at', start).lt('created_at', end)),
    countRows(db, 'audit_logs', brandId, (query) =>
      query.in('action', ['action_stopped', 'action_failed']).gte('created_at', start).lt('created_at', end),
    ),
  ]);

  const decisionRows = (decisions.data ?? []) as { decision: string }[];
  const approved = decisionRows.filter((row) => row.decision === 'approved').length;
  const rejected = decisionRows.filter((row) => row.decision === 'rejected').length;

  const lines: string[] = [];
  if (published + handoff === 0) {
    lines.push('No public action today.');
  } else {
    lines.push(`Published today: ${published}. Handed off today: ${handoff}.`);
  }
  lines.push(`${waiting} draft${waiting === 1 ? '' : 's'} waiting for review.`);
  if (approved + rejected > 0) {
    lines.push(`Approvals today: ${approved} approved, ${rejected} rejected.`);
  }
  if (people > 0) {
    lines.push(`Saved ${people} new ${people === 1 ? 'person' : 'people'} to the shortlist.`);
  }
  if (stopped > 0) {
    lines.push(`${stopped} action${stopped === 1 ? '' : 's'} stopped or failed today.`);
  }

  const body: DailyLineBody = {
    date,
    lines: lines.slice(0, 6),
    counts: { published, handoff, waiting, approved, rejected, people, stopped },
  };
  const saved = await upsertReport(db, brandId, 'daily', date, body as unknown as Record<string, unknown>);
  if (!saved.report) {
    return { error: saved.error };
  }

  await notify(db, brandId, {
    kind: 'report',
    title: 'Daily line ready',
    body: body.lines[0],
    dedupeKey: `report:daily:${date}`,
  });

  return { report: saved.report, body };
}

export async function buildWeeklyReview(
  db: Db,
  brandId: string,
  now = new Date(),
): Promise<{ report?: ReportRow; body?: WeeklyReviewBody; error?: string }> {
  const settings = await getSettings(db, brandId);
  const date = localParts(now, settings.timezone).date;
  const weekStart = mondayOf(date);
  const weekEnd = addDays(weekStart, 7);
  const start = startIso(weekStart);
  const end = startIso(weekEnd);

  const [strategy, goals, published, handoff, waiting, rejectedRows, metrics, peopleNew, touched, lessons, opportunities, pending, reconnect] =
    await Promise.all([
      db.from('brand_strategies').select('pillars, cadence').eq('brand_id', brandId).maybeSingle(),
      db.from('user_goals').select('title, metric, status').eq('brand_id', brandId).order('created_at', { ascending: false }),
      countRows(db, 'content_items', brandId, (query) =>
        query.eq('status', 'published').gte('published_at', start).lt('published_at', end),
      ),
      countRows(db, 'content_items', brandId, (query) =>
        query.eq('status', 'handoff').gte('updated_at', start).lt('updated_at', end),
      ),
      countRows(db, 'content_items', brandId, (query) => query.in('status', ['draft', 'in_review'])),
      db
        .from('approval_decisions')
        .select('decision')
        .eq('brand_id', brandId)
        .gte('decided_at', start)
        .lt('decided_at', end),
      db
        .from('post_metrics')
        .select('content_id, views, likes, replies, reposts')
        .eq('brand_id', brandId)
        .gte('captured_at', start)
        .lt('captured_at', end),
      countRows(db, 'people', brandId, (query) => query.gte('created_at', start).lt('created_at', end)),
      countRows(db, 'relationships', brandId, (query) =>
        query.not('last_touch_at', 'is', null).gte('updated_at', start).lt('updated_at', end),
      ),
      db
        .from('memory_items')
        .select('content')
        .eq('brand_id', brandId)
        .eq('kind', 'lesson')
        .eq('status', 'active')
        .gte('created_at', start)
        .lt('created_at', end),
      db
        .from('opportunities')
        .select('title, reason')
        .eq('brand_id', brandId)
        .eq('status', 'open')
        .gte('created_at', start)
        .lt('created_at', end),
      countRows(db, 'approval_requests', brandId, (query) => query.eq('status', 'pending')),
      countRows(db, 'connected_accounts', brandId, (query) => query.eq('status', 'needs_reconnect')),
    ]);

  const rejected = ((rejectedRows.data ?? []) as { decision: string }[]).filter((row) => row.decision === 'rejected').length;
  const metricRows = (metrics.data ?? []) as { content_id: string; views: number; likes: number; replies: number; reposts: number }[];
  const reach = metricRows.reduce(
    (total, row) => ({
      views: total.views + Number(row.views ?? 0),
      likes: total.likes + Number(row.likes ?? 0),
      replies: total.replies + Number(row.replies ?? 0),
      reposts: total.reposts + Number(row.reposts ?? 0),
    }),
    { views: 0, likes: 0, replies: 0, reposts: 0 },
  );

  const byContent = new Map<string, { views: number; likes: number; replies: number }>();
  for (const row of metricRows) {
    const current = byContent.get(row.content_id) ?? { views: 0, likes: 0, replies: 0 };
    byContent.set(row.content_id, {
      views: current.views + Number(row.views ?? 0),
      likes: current.likes + Number(row.likes ?? 0),
      replies: current.replies + Number(row.replies ?? 0),
    });
  }
  const ranked = [...byContent.entries()]
    .map(([contentId, value]) => ({ contentId, ...value, score: value.views + value.likes * 3 + value.replies * 5 }))
    .sort((a, b) => b.score - a.score);

  let worked: WeeklyReviewBody['worked'] = [];
  let didNot: WeeklyReviewBody['didNot'] = [];
  if (ranked.length > 0) {
    const ids = ranked.map((row) => row.contentId);
    const { data: contentRows } = await db.from('content_items').select('id, body').eq('brand_id', brandId).in('id', ids);
    const bodies = new Map(((contentRows ?? []) as { id: string; body: string }[]).map((row) => [row.id, row.body]));
    const describe = (row: (typeof ranked)[number]) => ({
      title: short(bodies.get(row.contentId) ?? 'A saved post', 80),
      detail: `${row.views} views, ${row.likes} likes, ${row.replies} replies.`,
    });
    worked = ranked.slice(0, 2).map(describe);
    if (ranked.length > 2) {
      didNot = ranked.slice(-2).reverse().map(describe);
    }
  }

  const followUps = await listFollowUps(db, brandId, { now });
  const activeGoal = ((goals.data ?? []) as { title: string; metric: string | null; status: string }[]).find(
    (row) => row.status === 'active',
  );
  const cadence = ((strategy.data?.cadence as { level?: string } | null)?.level ?? 'steady') as string;

  const nextWeekStart = addDays(weekStart, 7);
  let { data: plan } = await db
    .from('weekly_plans')
    .select('id')
    .eq('brand_id', brandId)
    .eq('week_start', nextWeekStart)
    .maybeSingle();
  if (!plan) {
    const { data: current } = await db
      .from('weekly_plans')
      .select('id')
      .eq('brand_id', brandId)
      .eq('week_start', weekStart)
      .maybeSingle();
    plan = current;
  }
  const { data: taskRows } = plan
    ? await db
        .from('plan_tasks')
        .select('title, reason, due_at, status')
        .eq('plan_id', plan.id)
        .in('status', ['proposed', 'approved'])
        .order('due_at', { ascending: true })
        .limit(7)
    : { data: [] };

  const decisions: string[] = [];
  if (pending > 0) {
    decisions.push(`${pending} approval request${pending === 1 ? '' : 's'} waiting.`);
  }
  if (reconnect > 0) {
    decisions.push(`${reconnect} connected account${reconnect === 1 ? '' : 's'} need a reconnect.`);
  }

  const body: WeeklyReviewBody = {
    weekStart,
    generatedAt: now.toISOString(),
    goal: activeGoal
      ? {
          title: activeGoal.title,
          metric: activeGoal.metric,
          publishedThisWeek: published + handoff,
          targetPosts: cadencePosts[cadence] ?? 3,
        }
      : null,
    reach: { hasData: metricRows.length > 0, ...reach },
    relationships: { newThisWeek: peopleNew, followUpsDue: followUps.length, touchedThisWeek: touched },
    content: { published, handoff, waiting, rejected },
    worked,
    didNot,
    lessons: ((lessons.data ?? []) as { content: string }[]).map((row) => row.content),
    opportunities: ((opportunities.data ?? []) as { title: string; reason: string | null }[]).map((row) => ({
      title: row.title,
      reason: row.reason,
    })),
    decisions,
    nextWeek: ((taskRows ?? []) as { title: string; reason: string | null; due_at: string | null }[]).map((row) => ({
      title: row.title,
      reason: row.reason,
      due: row.due_at,
    })),
    lines: [
      activeGoal ? `Goal: ${activeGoal.title}.` : 'No active goal.',
      `Published: ${published}. Handed off: ${handoff}.`,
      `Drafts waiting: ${waiting}.`,
      `Follow-ups due: ${followUps.length}.`,
      decisions.length > 0 ? decisions[0] : 'No decision is waiting.',
    ],
  };

  const saved = await upsertReport(db, brandId, 'weekly', weekStart, body as unknown as Record<string, unknown>);
  if (!saved.report) {
    return { error: saved.error };
  }

  await notify(db, brandId, {
    kind: 'report',
    title: 'Weekly review ready',
    body: body.lines.slice(0, 2).join(' '),
    dedupeKey: `report:weekly:${weekStart}`,
  });

  return { report: saved.report, body };
}

// The monthly check reads 30 days of real rows and recommends one change, or
// says keep going. It never changes the strategy by itself.
export async function buildMonthlyCheck(
  db: Db,
  brandId: string,
  now = new Date(),
): Promise<{ report?: ReportRow; body?: MonthlyCheckBody; error?: string }> {
  const settings = await getSettings(db, brandId);
  const date = localParts(now, settings.timezone).date;
  const periodStart = monthStartOf(date);
  const since = new Date(now.getTime() - 30 * DAY_MS).toISOString();

  const [strategy, contentRows, rejectedRows, lessons, planTasks, audiences] = await Promise.all([
    db.from('brand_strategies').select('pillars, cadence').eq('brand_id', brandId).maybeSingle(),
    db
      .from('content_items')
      .select('id, status, plan_task_id, published_at, updated_at')
      .eq('brand_id', brandId)
      .in('status', ['approved', 'handoff', 'published'])
      .gte('updated_at', since)
      .limit(500),
    db
      .from('approval_decisions')
      .select('decision')
      .eq('brand_id', brandId)
      .eq('decision', 'rejected')
      .gte('decided_at', since),
    db
      .from('memory_items')
      .select('content')
      .eq('brand_id', brandId)
      .eq('kind', 'lesson')
      .eq('status', 'active')
      .limit(200),
    db
      .from('plan_tasks')
      .select('title, brief')
      .eq('brand_id', brandId)
      .gte('created_at', since)
      .limit(500),
    db.from('audience_segments').select('name').eq('brand_id', brandId).order('created_at', { ascending: true }),
  ]);

  const pillars = ((strategy.data?.pillars as string[] | undefined) ?? []).map((pillar) => String(pillar).trim()).filter(Boolean);
  const tasks = (planTasks.data ?? []) as { title: string; brief: string | null }[];
  const approvedRows = (contentRows.data ?? []) as { id: string; status: string; plan_task_id: string | null }[];
  const rejectedCount = ((rejectedRows.data ?? []) as { decision: string }[]).length;
  const published = approvedRows.filter((row) => row.status === 'published').length;

  const { data: taskLinks } = approvedRows.some((row) => row.plan_task_id)
    ? await db
        .from('plan_tasks')
        .select('id, title, brief')
        .eq('brand_id', brandId)
        .in('id', approvedRows.map((row) => row.plan_task_id).filter((id): id is string => Boolean(id)))
    : { data: [] };
  const taskById = new Map(
    ((taskLinks ?? []) as { id: string; title: string; brief: string | null }[]).map((row) => [row.id, row]),
  );

  const avoided = ((lessons.data ?? []) as { content: string }[])
    .map((row) => row.content.match(/^Avoid the rejected topic:\s*(.+)$/i)?.[1]?.trim())
    .filter((topic): topic is string => Boolean(topic));

  const pillarStats = pillars.map((pillar) => {
    const key = pillar.toLowerCase();
    const approved = approvedRows.filter((row) => {
      const task = row.plan_task_id ? taskById.get(row.plan_task_id) : null;
      return `${task?.title ?? ''} ${task?.brief ?? ''}`.toLowerCase().includes(key);
    }).length;
    const rejected = avoided.filter((topic) => topic.toLowerCase().includes(key) || key.includes(topic.toLowerCase())).length;
    const planTaskCount = tasks.filter((task) => `${task.title} ${task.brief ?? ''}`.toLowerCase().includes(key)).length;
    return { pillar, approved, rejected, planTasks: planTaskCount };
  });

  const evidence: string[] = [
    `Approved, handed off or published drafts in the last 30 days: ${approvedRows.length}.`,
    `Rejected drafts in the last 30 days: ${rejectedCount}.`,
    `Published posts in the last 30 days: ${published}.`,
    ...pillarStats.map(
      (row) => `${row.pillar}: ${row.approved} approved, ${row.rejected} rejected, ${row.planTasks} plan task(s).`,
    ),
  ];
  if (pillars.length === 0) {
    evidence.push('No content pillar is saved.');
  }

  const audienceNames = ((audiences.data ?? []) as { name: string }[]).map((row) => row.name);
  const audienceLines =
    audienceNames.length === 0
      ? ['No audience segment is saved.']
      : [
          `Saved audiences: ${audienceNames.join(', ')}.`,
          'No audience-level data yet. Persona does not store platform metrics by audience.',
        ];

  const avoidedPillars = pillars.filter((pillar) =>
    avoided.some((topic) => topic.toLowerCase().includes(pillar.toLowerCase()) || pillar.toLowerCase().includes(topic.toLowerCase())),
  );
  const zeroApproved = pillarStats.filter((row) => row.approved === 0).map((row) => row.pillar);

  let recommendation: MonthlyCheckBody['recommendation'];
  if (avoidedPillars.length > 0) {
    recommendation = {
      kind: 'change',
      summary: `Pause ${avoidedPillars.join(', ')}. You rejected drafts on this topic in the last 30 days.`,
      change: { removePillars: avoidedPillars },
    };
  } else if (pillars.length > 1 && approvedRows.length >= 3 && zeroApproved.length > 0 && zeroApproved.length < pillars.length) {
    recommendation = {
      kind: 'change',
      summary: `Pause ${zeroApproved[0]}. It has no approved draft in the last 30 days, while another pillar does.`,
      change: { removePillars: [zeroApproved[0]] },
    };
  } else if (pillars.length === 0) {
    recommendation = {
      kind: 'keep',
      summary: 'Add at least one content pillar before the next check. There is nothing to compare yet.',
    };
  } else {
    recommendation = {
      kind: 'keep',
      summary: 'Keep going. There is not enough evidence to change the strategy.',
    };
  }

  const body: MonthlyCheckBody = {
    periodStart,
    generatedAt: now.toISOString(),
    evidence,
    audiences: audienceLines,
    pillars: pillarStats,
    recommendation,
    stats: { approved: approvedRows.length, rejected: rejectedCount, published },
  };

  const saved = await upsertReport(db, brandId, 'monthly', periodStart, body as unknown as Record<string, unknown>);
  if (!saved.report) {
    return { error: saved.error };
  }

  await notify(db, brandId, {
    kind: 'report',
    title: 'Monthly strategy check ready',
    body: recommendation.summary,
    dedupeKey: `report:monthly:${periodStart}`,
  });

  return { report: saved.report, body };
}

// Accepting a monthly check writes a new strategy version. The old version is
// kept, and the change is written to the audit log.
export async function applyMonthlyCheck(
  db: Db,
  brandId: string,
  reportId: string,
  changedBy?: string | null,
): Promise<{ applied: boolean; removed?: string[]; message?: string; error?: string }> {
  const { data } = await db
    .from('reports')
    .select('id, kind, period_start, body')
    .eq('id', reportId)
    .eq('brand_id', brandId)
    .maybeSingle();
  if (!data) {
    return { applied: false, error: 'Report not found.' };
  }
  if (data.kind !== 'monthly') {
    return { applied: false, error: 'Only a monthly check can change the strategy.' };
  }

  const body = data.body as MonthlyCheckBody;
  const remove = body?.recommendation?.change?.removePillars ?? [];
  if (body?.recommendation?.kind !== 'change' || remove.length === 0) {
    return { applied: false, message: 'This check recommends no strategy change.' };
  }

  const { data: strategy } = await db
    .from('brand_strategies')
    .select('positioning, pillars, cadence')
    .eq('brand_id', brandId)
    .maybeSingle();
  const current = ((strategy?.pillars as string[] | undefined) ?? []).filter(Boolean);
  const after = current.filter((pillar) => !remove.some((item) => item.toLowerCase() === pillar.toLowerCase()));
  if (after.length === current.length) {
    return { applied: false, message: 'The strategy already matches this check.' };
  }

  const cadenceValue = (strategy?.cadence as { level?: string } | null)?.level;
  const cadence = cadenceValue === 'light' || cadenceValue === 'heavy' ? cadenceValue : 'steady';
  const saved = await saveStrategyVersioned(
    db,
    brandId,
    {
      positioning: (strategy?.positioning as string | null) ?? null,
      pillars: after,
      cadence,
      note: `Monthly check ${data.period_start}: paused ${remove.join(', ')}.`,
    },
    changedBy ?? null,
  );
  if (!saved.strategy) {
    return { applied: false, error: saved.error };
  }

  await writeAudit({
    brand_id: brandId,
    action: 'monthly_check_accepted',
    target: reportId,
    metadata: { removed: remove, version: saved.strategy.version },
  });
  await db.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'strategy',
    summary: `Monthly check accepted. Paused ${remove.join(', ')}. Strategy version ${saved.strategy.version}.`,
    ref_id: reportId,
  });

  return { applied: true, removed: remove };
}

export async function listReports(
  db: Db,
  brandId: string,
  kind?: ReportKind,
  limit = 12,
): Promise<ReportRow[]> {
  let request = db
    .from('reports')
    .select('*')
    .eq('brand_id', brandId)
    .order('period_start', { ascending: false })
    .limit(limit);
  if (kind) {
    request = request.eq('kind', kind);
  }
  const { data } = await request;
  return (data ?? []) as ReportRow[];
}

export async function savePostMetrics(
  db: Db,
  brandId: string,
  contentId: string,
  input: { views: number; likes: number; replies: number; reposts: number; followers?: number | null },
): Promise<{ error?: string }> {
  const values = [input.views, input.likes, input.replies, input.reposts];
  if (values.some((value) => !Number.isInteger(value) || value < 0)) {
    return { error: 'Use whole numbers of zero or more.' };
  }
  if (
    input.followers !== null &&
    input.followers !== undefined &&
    (!Number.isInteger(input.followers) || input.followers < 0)
  ) {
    return { error: 'Followers must be a whole number of zero or more.' };
  }

  const { data: content } = await db
    .from('content_items')
    .select('id, status, platform')
    .eq('id', contentId)
    .eq('brand_id', brandId)
    .maybeSingle();
  if (!content) {
    return { error: 'Draft not found.' };
  }
  if (!['handoff', 'published'].includes(content.status as string)) {
    return { error: 'Metrics can be saved after a draft is handed off or published.' };
  }

  const { error } = await db.from('post_metrics').insert({
    brand_id: brandId,
    content_id: contentId,
    platform: content.platform,
    views: input.views,
    likes: input.likes,
    replies: input.replies,
    reposts: input.reposts,
    followers: input.followers ?? null,
    source: 'manual',
  });
  if (error) {
    return { error: error.message };
  }

  await writeAudit({
    brand_id: brandId,
    action: 'post_metrics_saved',
    target: contentId,
    metadata: { views: input.views, likes: input.likes, replies: input.replies, reposts: input.reposts },
  });
  return {};
}

export async function listPostMetrics(
  db: Db,
  brandId: string,
  contentId: string,
): Promise<{ id: string; views: number; likes: number; replies: number; reposts: number; captured_at: string }[]> {
  const { data } = await db
    .from('post_metrics')
    .select('id, views, likes, replies, reposts, captured_at')
    .eq('brand_id', brandId)
    .eq('content_id', contentId)
    .order('captured_at', { ascending: false })
    .limit(20);
  return (data ?? []) as { id: string; views: number; likes: number; replies: number; reposts: number; captured_at: string }[];
}
