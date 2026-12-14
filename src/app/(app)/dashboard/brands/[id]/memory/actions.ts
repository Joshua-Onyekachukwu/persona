'use server';

import { forget, remember, supersede, type MemoryKind } from '@/lib/agent/memory';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Db } from '@/lib/supabase/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export type MemoryState = { error?: string; message?: string };

const kinds = ['fact', 'preference', 'boundary', 'opinion', 'lesson', 'interaction', 'event'] as const;

const memoryInput = z.object({
  brandId: z.string().uuid(),
  kind: z.enum(kinds),
  content: z.string().trim().min(8, 'Use at least 8 characters.').max(500, 'Keep one memory under 500 characters.'),
  topics: z.string().trim().max(200).optional(),
  sourceId: z.string().uuid().optional().or(z.literal('')),
  confidence: z.enum(['stated', 'inferred', 'measured']).optional(),
});

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function path(brandId: string) {
  return `/dashboard/brands/${brandId}/memory`;
}

async function logAudit(row: { brand_id: string; action: string; target: string; metadata?: Record<string, unknown> }) {
  try {
    const admin = createAdminClient();
    await admin.from('audit_logs').insert({ actor: 'user', ...row });
  } catch (error) {
    console.error('audit log failed', error);
  }
}

export async function addMemory(_prev: MemoryState, formData: FormData): Promise<MemoryState> {
  const parsed = memoryInput.safeParse({
    brandId: text(formData, 'brandId'),
    kind: text(formData, 'kind') || 'fact',
    content: text(formData, 'content'),
    topics: text(formData, 'topics'),
    sourceId: text(formData, 'sourceId'),
    confidence: text(formData, 'confidence') || 'stated',
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }

  const supabase = await createClient();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', parsed.data.brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const result = await remember(supabase as unknown as Db, parsed.data.brandId, {
    kind: parsed.data.kind as MemoryKind,
    content: parsed.data.content,
    sourceId: parsed.data.sourceId || null,
    confidence: parsed.data.confidence,
    topics: (parsed.data.topics ?? '').split(',').map((topic) => topic.trim()).filter(Boolean),
  });

  if (!result.item) {
    return { error: result.error ?? 'Could not save the memory.' };
  }

  await logAudit({
    brand_id: parsed.data.brandId,
    action: 'memory_added',
    target: result.item.id,
    metadata: { kind: result.item.kind },
  });

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Memory saved. Every plan and draft can use it now.' };
}

export async function editMemory(_prev: MemoryState, formData: FormData): Promise<MemoryState> {
  const parsed = memoryInput.safeParse({
    brandId: text(formData, 'brandId'),
    kind: text(formData, 'kind') || 'fact',
    content: text(formData, 'content'),
    topics: text(formData, 'topics'),
    sourceId: text(formData, 'sourceId'),
    confidence: text(formData, 'confidence') || 'stated',
  });
  const memoryId = text(formData, 'memoryId');
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check the form.' };
  }
  if (!z.string().uuid().safeParse(memoryId).success) {
    return { error: 'Memory row not found.' };
  }

  const supabase = await createClient();
  const { data: brand } = await supabase.from('brands').select('id').eq('id', parsed.data.brandId).maybeSingle();
  if (!brand) {
    return { error: 'Brand not found.' };
  }

  const result = await supersede(supabase as unknown as Db, parsed.data.brandId, memoryId, {
    kind: parsed.data.kind as MemoryKind,
    content: parsed.data.content,
    sourceId: parsed.data.sourceId || null,
    confidence: parsed.data.confidence,
    topics: (parsed.data.topics ?? '').split(',').map((topic) => topic.trim()).filter(Boolean),
  });

  if (!result.item) {
    return { error: result.error ?? 'Could not save the memory.' };
  }

  await logAudit({
    brand_id: parsed.data.brandId,
    action: 'memory_edited',
    target: result.item.id,
    metadata: { kind: result.item.kind, previous_id: memoryId },
  });

  revalidatePath(path(parsed.data.brandId));
  return { message: 'Memory saved. The old row is kept as superseded.' };
}

export async function removeMemory(formData: FormData): Promise<void> {
  const brandId = text(formData, 'brandId');
  const memoryId = text(formData, 'memoryId');
  if (!brandId || !memoryId) {
    return;
  }

  const supabase = await createClient();
  const { error } = await forget(supabase as unknown as Db, brandId, memoryId);
  if (error) {
    console.error('memory removal failed', error);
    return;
  }

  await logAudit({ brand_id: brandId, action: 'memory_removed', target: memoryId });
  revalidatePath(path(brandId));
}
