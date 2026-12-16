import { writeAudit } from '@/lib/agent/audit';
import type { Db } from '@/lib/supabase/db';

export type AutonomyMode = 'review' | 'supervised' | 'autonomous';
export type PermissionValue = 'auto' | 'ask' | 'off';

export const autonomyModes: AutonomyMode[] = ['review', 'supervised', 'autonomous'];

export const actionNames = [
  'research',
  'discover_people',
  'draft_content',
  'schedule_content',
  'publish_post',
  'publish_thread',
  'comment',
  'follow',
  'send_message',
  'accept_invite',
  'delete_content',
] as const;

export type ActionName = (typeof actionNames)[number];

export const actionLabels: Record<ActionName, string> = {
  research: 'Web research',
  discover_people: 'Find people',
  draft_content: 'Write drafts',
  schedule_content: 'Place drafts on the calendar',
  publish_post: 'Publish a post',
  publish_thread: 'Publish a thread',
  comment: 'Reply or comment',
  follow: 'Follow',
  send_message: 'Send a direct message',
  accept_invite: 'Accept a connection invite',
  delete_content: 'Delete a published post',
};

const publicActions = new Set<ActionName>([
  'publish_post',
  'publish_thread',
  'comment',
  'follow',
  'send_message',
  'accept_invite',
  'delete_content',
]);

export type ActionLimits = {
  daily?: number;
  weekly?: number;
  per_person_weekly?: number;
  link_allowed?: boolean;
};

export const defaultLimits: Partial<Record<ActionName, ActionLimits>> = {
  publish_post: { daily: 2, weekly: 8 },
  publish_thread: { daily: 2, weekly: 8 },
  comment: { daily: 5, weekly: 20 },
  follow: { daily: 20, weekly: 100, per_person_weekly: 1 },
  send_message: { daily: 0, weekly: 0, per_person_weekly: 1 },
  accept_invite: { daily: 10, weekly: 40 },
};

// A mode sets defaults for every action. Each row can then be tuned on its own.
export function modeDefaults(mode: AutonomyMode): Record<ActionName, PermissionValue> {
  const all = Object.fromEntries(actionNames.map((action) => [action, 'auto'])) as Record<
    ActionName,
    PermissionValue
  >;

  if (mode === 'review') {
    for (const action of actionNames) {
      if (publicActions.has(action) || action === 'schedule_content') {
        all[action] = 'ask';
      }
    }
    all.send_message = 'off';
    return all;
  }

  if (mode === 'supervised') {
    all.publish_post = 'ask';
    all.publish_thread = 'ask';
    all.comment = 'ask';
    all.follow = 'ask';
    all.accept_invite = 'ask';
    all.delete_content = 'ask';
    all.send_message = 'off';
    return all;
  }

  // autonomous: public actions run inside their limits. Direct messages,
  // connection invites and deleting a published post still ask.
  all.accept_invite = 'ask';
  all.delete_content = 'ask';
  all.send_message = 'off';
  return all;
}

export type BrandSettings = {
  brand_id: string;
  mode: AutonomyMode;
  paused: boolean;
  timezone: string;
  quiet_hours: boolean;
  quiet_start: number;
  quiet_end: number;
  weekly_mail: boolean;
};

export const defaultSettings: Omit<BrandSettings, 'brand_id'> = {
  mode: 'supervised',
  paused: false,
  timezone: 'UTC',
  quiet_hours: true,
  quiet_start: 22,
  quiet_end: 7,
  weekly_mail: true,
};

export type PermissionRow = {
  action: ActionName;
  value: PermissionValue;
  limits: ActionLimits;
};

export async function getSettings(db: Db, brandId: string): Promise<BrandSettings> {
  const { data } = await db.from('brand_settings').select('*').eq('brand_id', brandId).maybeSingle();
  if (!data) {
    return { brand_id: brandId, ...defaultSettings };
  }
  return {
    brand_id: brandId,
    mode: (data.mode as AutonomyMode) ?? defaultSettings.mode,
    paused: Boolean(data.paused),
    timezone: (data.timezone as string) || 'UTC',
    quiet_hours: Boolean(data.quiet_hours),
    quiet_start: Number(data.quiet_start ?? defaultSettings.quiet_start),
    quiet_end: Number(data.quiet_end ?? defaultSettings.quiet_end),
    weekly_mail: Boolean(data.weekly_mail),
  };
}

export async function listPermissions(db: Db, brandId: string): Promise<PermissionRow[]> {
  const settings = await getSettings(db, brandId);
  const { data } = await db
    .from('action_permissions')
    .select('action, value, limits')
    .eq('brand_id', brandId);
  const byAction = new Map(
    ((data ?? []) as { action: string; value: string; limits: Partial<Record<ActionName, ActionLimits>> }[]).map(
      (row) => [row.action, row],
    ),
  );
  const defaults = modeDefaults(settings.mode);

  return actionNames.map((action) => {
    const row = byAction.get(action);
    const rawLimits = (row?.limits ?? {}) as ActionLimits;
    return {
      action,
      value: (row?.value as PermissionValue | undefined) ?? defaults[action],
      limits: { ...(defaultLimits[action] ?? {}), ...rawLimits },
    };
  });
}

// A mode change resets every action to that mode's defaults and writes an
// audit row. The person can tune one action after the change.
export async function setMode(
  db: Db,
  brandId: string,
  mode: AutonomyMode,
  changedBy?: string | null,
): Promise<{ error?: string }> {
  if (!autonomyModes.includes(mode)) {
    return { error: 'Choose a valid mode.' };
  }

  const before = await getSettings(db, brandId);
  const { error } = await db.from('brand_settings').upsert(
    { brand_id: brandId, mode },
    { onConflict: 'brand_id' },
  );
  if (error) {
    return { error: error.message };
  }

  const defaults = modeDefaults(mode);
  const rows = actionNames.map((action) => ({
    brand_id: brandId,
    action,
    value: defaults[action],
    limits: defaultLimits[action] ?? {},
    changed_by: changedBy ?? null,
  }));
  const { error: permError } = await db
    .from('action_permissions')
    .upsert(rows, { onConflict: 'brand_id,action' });
  if (permError) {
    return { error: permError.message };
  }

  await writeAudit({
    brand_id: brandId,
    action: 'mode_changed',
    target: mode,
    metadata: { before: before.mode, after: mode },
  });
  await db.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'autonomy',
    summary: `Mode changed from ${before.mode} to ${mode}.`,
  });

  return {};
}

export async function setPermission(
  db: Db,
  brandId: string,
  action: ActionName,
  value: PermissionValue,
  options: { limits?: ActionLimits; changedBy?: string | null } = {},
): Promise<{ error?: string }> {
  if (!actionNames.includes(action)) {
    return { error: 'Choose a valid action.' };
  }
  if (!['auto', 'ask', 'off'].includes(value)) {
    return { error: 'Choose auto, ask or off.' };
  }
  if (action === 'send_message' && value === 'auto') {
    return { error: 'Direct messages stay manual in v1. Choose ask or off.' };
  }

  const existing = await listPermissions(db, brandId);
  const before = existing.find((row) => row.action === action);
  const limits = options.limits ? { ...(before?.limits ?? {}), ...options.limits } : (before?.limits ?? {});

  const { error } = await db.from('action_permissions').upsert(
    {
      brand_id: brandId,
      action,
      value,
      limits,
      changed_by: options.changedBy ?? null,
    },
    { onConflict: 'brand_id,action' },
  );
  if (error) {
    return { error: error.message };
  }

  await writeAudit({
    brand_id: brandId,
    action: 'permission_changed',
    target: action,
    metadata: { before: before?.value ?? null, after: value },
  });

  return {};
}

export async function setBrandPaused(
  db: Db,
  brandId: string,
  paused: boolean,
): Promise<{ error?: string }> {
  const { error } = await db
    .from('brand_settings')
    .upsert({ brand_id: brandId, paused }, { onConflict: 'brand_id' });
  if (error) {
    return { error: error.message };
  }

  if (paused) {
    await db
      .from('agent_queue')
      .update({ status: 'paused', lease_until: null, locked_by: null })
      .eq('brand_id', brandId)
      .in('status', ['queued', 'leased']);
  } else {
    await db
      .from('agent_queue')
      .update({ status: 'queued', run_after: new Date().toISOString(), lease_until: null, locked_by: null })
      .eq('brand_id', brandId)
      .eq('status', 'paused');
  }

  await writeAudit({
    brand_id: brandId,
    action: paused ? 'brand_paused' : 'brand_resumed',
    target: 'brand',
  });
  await db.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'autonomy',
    summary: paused ? 'Brand paused. Queued work waits.' : 'Brand resumed. Queued work can run again.',
  });

  return {};
}

export async function updateSettings(
  db: Db,
  brandId: string,
  input: {
    timezone: string;
    quietHours: boolean;
    quietStart: number;
    quietEnd: number;
    weeklyMail: boolean;
  },
): Promise<{ error?: string }> {
  if (!isValidTimezone(input.timezone)) {
    return { error: 'Choose a valid timezone, for example Europe/London.' };
  }
  if (
    !Number.isInteger(input.quietStart) ||
    !Number.isInteger(input.quietEnd) ||
    input.quietStart < 0 ||
    input.quietStart > 23 ||
    input.quietEnd < 0 ||
    input.quietEnd > 23
  ) {
    return { error: 'Quiet hours must be whole hours between 0 and 23.' };
  }

  const before = await getSettings(db, brandId);
  const { error } = await db.from('brand_settings').upsert(
    {
      brand_id: brandId,
      timezone: input.timezone,
      quiet_hours: input.quietHours,
      quiet_start: input.quietStart,
      quiet_end: input.quietEnd,
      weekly_mail: input.weeklyMail,
    },
    { onConflict: 'brand_id' },
  );
  if (error) {
    return { error: error.message };
  }

  await writeAudit({
    brand_id: brandId,
    action: 'settings_changed',
    target: brandId,
    metadata: {
      before: { timezone: before.timezone, quiet_hours: before.quiet_hours, quiet_start: before.quiet_start, quiet_end: before.quiet_end, weekly_mail: before.weekly_mail },
      after: input,
    },
  });
  return {};
}

export function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: timezone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function localParts(date: Date, timeZone: string): { hour: number; weekday: string; date: string } {
  const zone = isValidTimezone(timeZone) ? timeZone : 'UTC';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
    weekday: 'short',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = Number(get('hour')) % 24;
  return { hour, weekday: get('weekday'), date: `${get('year')}-${get('month')}-${get('day')}` };
}

export function inQuietHours(settings: BrandSettings, now = new Date()): boolean {
  if (!settings.quiet_hours) {
    return false;
  }
  const { hour } = localParts(now, settings.timezone);
  if (settings.quiet_start === settings.quiet_end) {
    return false;
  }
  if (settings.quiet_start < settings.quiet_end) {
    return hour >= settings.quiet_start && hour < settings.quiet_end;
  }
  return hour >= settings.quiet_start || hour < settings.quiet_end;
}

const capabilityMap: Record<string, string> = {
  publish_post: 'post',
  publish_thread: 'post',
  comment: 'reply',
  follow: 'follow',
  accept_invite: 'connect',
  delete_content: 'post',
};

function capabilityFor(action: ActionName, platform: string | null): string {
  if (action === 'send_message') {
    return platform === 'x' ? 'dm' : 'message';
  }
  if (action === 'comment' && platform === 'linkedin') {
    return 'comment';
  }
  return capabilityMap[action] ?? action;
}

export type GateDecision = 'auto' | 'ask' | 'off' | 'paused' | 'stopped_limit';

export type GateResult = {
  decision: GateDecision;
  action: ActionName;
  rule: string;
  reason: string;
  permission: PermissionValue;
};

// The runtime permission gate. It is code, not a prompt. The checks run in
// this order: pause, permission, platform capability, quiet hours, limits.
export async function evaluateGate(
  db: Db,
  brandId: string,
  input: { action: ActionName; platform?: string | null; target?: string | null; now?: Date },
): Promise<GateResult> {
  const now = input.now ?? new Date();
  const settings = await getSettings(db, brandId);

  if (settings.paused) {
    return {
      decision: 'paused',
      action: input.action,
      rule: 'brand_paused',
      reason: 'The brand is paused. The action waits until someone resumes it.',
      permission: 'ask',
    };
  }

  const permissions = await listPermissions(db, brandId);
  const permission = permissions.find((row) => row.action === input.action);
  const value: PermissionValue = permission?.value ?? modeDefaults(settings.mode)[input.action];

  if (value === 'off') {
    return {
      decision: 'off',
      action: input.action,
      rule: 'permission:off',
      reason: `${actionLabels[input.action]} is turned off for this brand.`,
      permission: value,
    };
  }

  if (value === 'ask') {
    return {
      decision: 'ask',
      action: input.action,
      rule: 'permission:ask',
      reason: `${actionLabels[input.action]} needs your approval.`,
      permission: value,
    };
  }

  // An automatic public action also needs an open platform path.
  if (publicActions.has(input.action)) {
    const platform = input.platform ?? 'x';
    const capabilityAction = capabilityFor(input.action, platform);
    const { data: capability } = await db
      .from('platform_capabilities')
      .select('availability, notes')
      .eq('platform', platform)
      .eq('action', capabilityAction)
      .maybeSingle();
    const availability = (capability?.availability as string | undefined) ?? 'unknown';
    if (availability !== 'open') {
      return {
        decision: 'ask',
        action: input.action,
        rule: `platform:${platform}:${availability}`,
        reason: `${platform === 'x' ? 'X' : platform === 'linkedin' ? 'LinkedIn' : platform} ${capabilityAction} is ${availability.replace('_', ' ')}. The action waits for a person.`,
        permission: value,
      };
    }
  }

  if (inQuietHours(settings, now)) {
    return {
      decision: 'stopped_limit',
      action: input.action,
      rule: 'quiet_hours',
      reason: `Quiet hours (${settings.quiet_start}:00 to ${settings.quiet_end}:00 ${settings.timezone}) block automatic actions.`,
      permission: value,
    };
  }

  const limits: ActionLimits = { ...(defaultLimits[input.action] ?? {}), ...(permission?.limits ?? {}) };
  const counts = await countAutoActions(db, brandId, input.action, now);

  if (typeof limits.daily === 'number' && counts.daily >= limits.daily) {
    return {
      decision: 'stopped_limit',
      action: input.action,
      rule: `limit:daily:${limits.daily}`,
      reason: `Daily limit reached for ${actionLabels[input.action].toLowerCase()} (${counts.daily} of ${limits.daily}).`,
      permission: value,
    };
  }
  if (typeof limits.weekly === 'number' && counts.weekly >= limits.weekly) {
    return {
      decision: 'stopped_limit',
      action: input.action,
      rule: `limit:weekly:${limits.weekly}`,
      reason: `Weekly limit reached for ${actionLabels[input.action].toLowerCase()} (${counts.weekly} of ${limits.weekly}).`,
      permission: value,
    };
  }
  if (
    typeof limits.per_person_weekly === 'number' &&
    input.target &&
    (counts.byTarget[input.target] ?? 0) >= limits.per_person_weekly
  ) {
    return {
      decision: 'stopped_limit',
      action: input.action,
      rule: `limit:per_person_weekly:${limits.per_person_weekly}`,
      reason: 'This person was already touched this week.',
      permission: value,
    };
  }

  return {
    decision: 'auto',
    action: input.action,
    rule: 'permission:auto',
    reason: `${actionLabels[input.action]} is allowed inside the saved limits.`,
    permission: value,
  };
}

async function countAutoActions(
  db: Db,
  brandId: string,
  action: ActionName,
  now: Date,
): Promise<{ daily: number; weekly: number; byTarget: Record<string, number> }> {
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const weekStart = new Date(dayStart);
  const offset = (weekStart.getUTCDay() + 6) % 7;
  weekStart.setUTCDate(weekStart.getUTCDate() - offset);

  const { data } = await db
    .from('audit_logs')
    .select('metadata, created_at')
    .eq('brand_id', brandId)
    .eq('action', 'auto_action')
    .gte('created_at', weekStart.toISOString())
    .limit(1000);

  let daily = 0;
  let weekly = 0;
  const byTarget: Record<string, number> = {};

  for (const row of (data ?? []) as { metadata: Record<string, unknown> | null; created_at: string }[]) {
    if (row.metadata?.action !== action) {
      continue;
    }
    weekly += 1;
    if (new Date(row.created_at).getTime() >= dayStart.getTime()) {
      daily += 1;
    }
    const target = row.metadata?.target;
    if (typeof target === 'string' && target) {
      byTarget[target] = (byTarget[target] ?? 0) + 1;
    }
  }

  return { daily, weekly, byTarget };
}

// Every automatic action writes an audit row with the rule that allowed it,
// so a public action can be traced back to its permission.
export async function recordAutoAction(
  db: Db,
  brandId: string,
  input: { action: ActionName; rule: string; platform?: string | null; target?: string | null; detail?: string },
): Promise<{ error?: string }> {
  await db.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'auto_action',
    summary: `${actionLabels[input.action]} ran automatically (${input.rule}).${input.detail ? ` ${input.detail}` : ''}`,
    ref_id: input.target ?? null,
  });
  return writeAudit({
    brand_id: brandId,
    actor: 'agent',
    action: 'auto_action',
    target: input.target ?? null,
    metadata: {
      action: input.action,
      rule: input.rule,
      platform: input.platform ?? null,
      target: input.target ?? null,
      detail: input.detail ?? null,
    },
  });
}

export const earnedAutonomyThreshold = 20;

export type EarnedAutonomy = {
  eligible: boolean;
  count: number;
  needed: number;
  reason: string;
};

// The autonomous mode offer appears only with evidence: approved, handed off
// or published model drafts at version 1 with every check passing.
export async function earnedAutonomy(db: Db, brandId: string): Promise<EarnedAutonomy> {
  const { data } = await db
    .from('content_items')
    .select('id, version, draft_source, draft_checks, status')
    .eq('brand_id', brandId)
    .in('status', ['approved', 'handoff', 'published'])
    .eq('version', 1)
    .eq('draft_source', 'model')
    .limit(500);

  const rows = (data ?? []) as {
    version: number;
    draft_source: string | null;
    draft_checks: { ok?: boolean }[] | null;
    status: string;
  }[];

  const clean = rows.filter((row) => {
    const checks = Array.isArray(row.draft_checks) ? row.draft_checks : [];
    return checks.length > 0 && checks.every((check) => check.ok === true);
  });

  const count = clean.length;
  const eligible = count >= earnedAutonomyThreshold;
  return {
    eligible,
    count,
    needed: earnedAutonomyThreshold,
    reason: eligible
      ? `${count} clean model drafts were approved without a failed check. Autonomous mode can be offered.`
      : `${count} of ${earnedAutonomyThreshold} clean model drafts approved without a failed check.`,
  };
}
