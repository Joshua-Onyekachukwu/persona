import { saveStrategyVersioned } from '@/lib/agent/strategy';
import type { Db } from '@/lib/supabase/db';

export type ChangeLine = { field: string; before?: string; after?: string };

export type InstructionResult = { reply: string; diff: ChangeLine[]; changed: boolean };

export type ParsedInstruction =
  | { kind: 'focus'; topic: string }
  | { kind: 'boundary'; topic: string }
  | { kind: 'preference'; content: string }
  | { kind: 'goal'; title: string }
  | { kind: 'unknown' };

function cleanTopic(value: string): string {
  return value
    .replace(/["'“”]/g, '')
    .replace(/\s+(this|next)\s+(month|week|quarter)\s*$/i, '')
    .replace(/[.!?]+$/, '')
    .trim()
    .slice(0, 60);
}

// A small set of clear instructions, read in code. A model can widen this
// later; the write path and the diff stay the same.
export function parseInstruction(text: string): ParsedInstruction {
  const value = text.trim();

  const focus = value.match(/^(?:focus|focus more|go deeper)\s+(?:on|into)?\s*(.+)$/i);
  if (focus) {
    const topic = cleanTopic(focus[1]);
    return topic.length >= 2 ? { kind: 'focus', topic } : { kind: 'unknown' };
  }

  const boundary = value.match(/(?:stop|don't|do not)\s+(?:posting|talking|writing)\s+about\s+(.+)$/i);
  if (boundary) {
    const topic = cleanTopic(boundary[1]);
    return topic.length >= 2 ? { kind: 'boundary', topic } : { kind: 'unknown' };
  }

  const goal = value.match(/^(?:goal|my goal is)[:\s]+(.+)$/i);
  if (goal) {
    const title = value.slice(goal[0].length - goal[1].length).replace(/[.!?]+$/, '').trim().slice(0, 120);
    return title.length >= 3 ? { kind: 'goal', title } : { kind: 'unknown' };
  }

  const preferences: [RegExp, string][] = [
    [/no emoji/i, 'No emoji.'],
    [/no hashtags?/i, 'No hashtags.'],
    [/no politics/i, 'No politics.'],
    [/shorter sentences/i, 'Use short sentences.'],
    [/plain english/i, 'Use plain English.'],
    [/no exclamation marks?/i, 'No exclamation marks.'],
  ];
  const found = preferences.filter(([pattern]) => pattern.test(value)).map(([, content]) => content);
  if (found.length > 0) {
    return { kind: 'preference', content: [...new Set(found)].join(' ') };
  }

  return { kind: 'unknown' };
}

async function chatSession(db: Db, brandId: string): Promise<string | null> {
  const { data } = await db
    .from('agent_sessions')
    .select('id')
    .eq('brand_id', brandId)
    .eq('kind', 'chat')
    .order('created_at', { ascending: false })
    .limit(1);

  const existing = ((data ?? []) as { id: string }[])[0];
  if (existing) {
    return existing.id;
  }

  const { data: created } = await db
    .from('agent_sessions')
    .insert({ brand_id: brandId, kind: 'chat' })
    .select('id')
    .single();

  return (created?.id as string | undefined) ?? null;
}

// Applies one instruction, writes the memory or strategy row, then records the
// diff. It never grants a permission and never publishes anything.
export async function applyInstruction(db: Db, brandId: string, text: string): Promise<InstructionResult> {
  const instruction = text.trim().slice(0, 500);
  if (instruction.length < 3) {
    return { reply: 'Write the instruction first.', diff: [], changed: false };
  }

  const parsed = parseInstruction(instruction);
  const diff: ChangeLine[] = [];
  let reply = '';

  if (parsed.kind === 'unknown') {
    reply =
      'I did not find a change in that sentence. Try “Focus on AI engineering this month”, “Stop posting about politics”, “No emoji”, or “Goal: 2,000 followers by March”.';
  }

  if (parsed.kind === 'focus') {
    const { data: strategy } = await db
      .from('brand_strategies')
      .select('positioning, pillars, cadence')
      .eq('brand_id', brandId)
      .maybeSingle();

    const before = ((strategy?.pillars as string[] | undefined) ?? []).filter(Boolean);
    const exists = before.some((pillar) => pillar.toLowerCase() === parsed.topic.toLowerCase());
    const after = exists ? before : [...before, parsed.topic];
    const cadenceValue = (strategy?.cadence as { level?: string } | null)?.level;
    const cadence = cadenceValue === 'light' || cadenceValue === 'heavy' ? cadenceValue : 'steady';

    // A chat change is a strategy change: it keeps the old version.
    await saveStrategyVersioned(db, brandId, {
      positioning: (strategy?.positioning as string | null) ?? null,
      pillars: after,
      cadence,
      note: `Chat instruction: ${instruction}`,
    });

    await db.from('memory_items').insert({
      brand_id: brandId,
      kind: 'preference',
      content: `Focus on ${parsed.topic} this month.`,
      topics: parsed.topic.toLowerCase().split(/\s+/).slice(0, 4),
      confidence: 'stated',
      status: 'active',
    });

    diff.push({ field: 'Pillars', before: before.join(', ') || 'none', after: after.join(', ') });
    reply = exists
      ? `${parsed.topic} is already a pillar. I saved the focus as a memory row, so drafts stay on it.`
      : `Added ${parsed.topic} as a pillar and saved the focus as a memory row. Rebuild this week’s plan to use it.`;
  }

  if (parsed.kind === 'boundary') {
    const topics = parsed.topic.toLowerCase().split(/\s+/).slice(0, 4);
    const content = `Do not post about ${parsed.topic}.`;
    const { data: existing } = await db
      .from('memory_items')
      .select('id')
      .eq('brand_id', brandId)
      .eq('kind', 'boundary')
      .ilike('content', content)
      .maybeSingle();

    if (!existing) {
      await db.from('memory_items').insert({
        brand_id: brandId,
        kind: 'boundary',
        content,
        topics,
        confidence: 'stated',
        status: 'active',
      });
    }

    diff.push({ field: 'Boundary', after: content });
    reply = existing
      ? 'That boundary is already saved.'
      : 'Saved the boundary. Every new draft is checked against it before it can go for approval.';
  }

  if (parsed.kind === 'preference') {
    const { data: existing } = await db
      .from('memory_items')
      .select('id')
      .eq('brand_id', brandId)
      .eq('kind', 'preference')
      .ilike('content', `%${parsed.content}%`)
      .maybeSingle();

    if (!existing) {
      await db.from('memory_items').insert({
        brand_id: brandId,
        kind: 'preference',
        content: parsed.content,
        topics: ['style'],
        confidence: 'stated',
        status: 'active',
      });
    }

    diff.push({ field: 'Preference', after: parsed.content });
    reply = existing ? 'That preference is already saved.' : 'Saved the preference for every plan and draft.';
  }

  if (parsed.kind === 'goal') {
    await db.from('user_goals').insert({
      brand_id: brandId,
      title: parsed.title,
      status: 'active',
    });

    diff.push({ field: 'Goal', after: parsed.title });
    reply = 'Saved the goal as the active aim. Rebuild this week’s plan to put it to work.';
  }

  const sessionId = await chatSession(db, brandId);
  if (sessionId) {
    await db.from('agent_messages').insert([
      { session_id: sessionId, brand_id: brandId, role: 'user', content: instruction },
      { session_id: sessionId, brand_id: brandId, role: 'assistant', content: reply },
    ]);
  }

  await db.from('agent_changes').insert({ brand_id: brandId, instruction, diff });
  await db.from('agent_activity').insert({ brand_id: brandId, kind: 'chat', summary: reply });

  return { reply, diff, changed: diff.length > 0 };
}
