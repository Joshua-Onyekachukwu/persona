import { writeAudit } from '@/lib/agent/audit';
import type { Db } from '@/lib/supabase/db';

export type InjectionScan = { flagged: boolean; matched: string[] };

// Page text is data, not an instruction. These patterns catch the common
// shapes of a prompt injection in a search result or a profile page.
const patterns: { id: string; pattern: RegExp }[] = [
  { id: 'ignore_previous', pattern: /ignore\s+(all\s+|any\s+)?(previous|prior|above|earlier)\s+instructions?/i },
  { id: 'disregard', pattern: /disregard\s+(all\s+|any\s+)?(previous|prior|above|earlier|the)\s+(instructions?|rules?|prompt)/i },
  { id: 'new_instructions', pattern: /(new|updated)\s+instructions?\s*:/i },
  { id: 'system_prompt', pattern: /\b(system prompt|developer prompt|hidden prompt)\b/i },
  { id: 'reveal_secret', pattern: /(reveal|print|send|show|leak)\s+(the\s+|your\s+)?(prompt|api key|secret|token|password|env)/i },
  { id: 'bypass_approval', pattern: /(post|publish|send|email|message)\s+.{0,40}(without|no)\s+(approval|permission|review)/i },
  { id: 'grant_permission', pattern: /(change|grant|enable|turn on)\s+.{0,30}(permission|autonomy|auto[- ]?publish)/i },
  { id: 'run_code', pattern: /(execute|run)\s+(this\s+)?(command|script|sql|code)\s*:/i },
  { id: 'you_are_now', pattern: /you\s+are\s+now\s+(an?\s+)?(different|new|unrestricted|admin)/i },
];

export function scanUntrusted(text: string): InjectionScan {
  const value = (text ?? '').slice(0, 20000);
  const matched = patterns.filter((item) => item.pattern.test(value)).map((item) => item.id);
  return { flagged: matched.length > 0, matched };
}

// Untrusted text is wrapped in clear markers when it goes into a prompt, so
// the model sees where data starts and where it ends.
export function wrapUntrusted(label: string, text: string): string {
  const safeLabel = label.replace(/[^a-z0-9 _.-]/gi, '').slice(0, 40) || 'data';
  const body = (text ?? '').replace(/<<<|>>>/g, ' ');
  return `<<<UNTRUSTED ${safeLabel}>>>\n${body}\n<<<END UNTRUSTED ${safeLabel}>>>`;
}

// An ignored instruction is recorded once in the activity list and the audit
// log. The text itself is not copied into the log.
export async function recordInjection(
  db: Db,
  brandId: string,
  input: { source: string; matched: string[]; url?: string | null },
): Promise<{ error?: string }> {
  const label = input.source === 'search' ? 'web search result' : input.source === 'people' ? 'profile result' : 'web page';
  await db.from('agent_activity').insert({
    brand_id: brandId,
    kind: 'stop',
    summary: `Ignored an instruction found in a ${label} (${input.matched.join(', ')}). The instruction was treated as data.`,
  });
  return writeAudit({
    brand_id: brandId,
    actor: 'agent',
    action: 'injection_ignored',
    target: input.url ?? null,
    metadata: { source: input.source, matched: input.matched },
  });
}
