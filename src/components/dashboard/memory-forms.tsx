'use client';

import { addMemory, editMemory, type MemoryState } from '@/app/(app)/dashboard/brands/[id]/memory/actions';
import type { MemoryKind } from '@/lib/agent/memory';
import { useActionState, useState } from 'react';

const initialState: MemoryState = {};

const labelClass = 'text-tagline-2 text-secondary dark:text-accent font-medium';

export function MemoryForm({
  brandId,
  sources,
}: {
  brandId: string;
  sources: { id: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(addMemory, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="kind" className={labelClass}>
            Kind
          </label>
          <select id="kind" name="kind" defaultValue="preference" className="auth-form-input">
            <option value="preference">Preference</option>
            <option value="boundary">Boundary</option>
            <option value="fact">Fact</option>
            <option value="opinion">Opinion</option>
            <option value="lesson">Lesson</option>
            <option value="interaction">Interaction</option>
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="confidence" className={labelClass}>
            Where it comes from
          </label>
          <select id="confidence" name="confidence" defaultValue="stated" className="auth-form-input">
            <option value="stated">I said it</option>
            <option value="measured">A result I measured</option>
            <option value="inferred">I inferred it</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="content" className={labelClass}>
          One sentence
        </label>
        <textarea
          id="content"
          name="content"
          rows={3}
          required
          maxLength={500}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder="No emoji. Short sentences. No politics."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="topics" className={labelClass}>
            Topics (comma separated)
          </label>
          <input
            id="topics"
            name="topics"
            className="auth-form-input"
            placeholder="ai engineering, hiring"
            maxLength={200}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="sourceId" className={labelClass}>
            Source (optional)
          </label>
          <select id="sourceId" name="sourceId" defaultValue="" className="auth-form-input">
            <option value="">My own words</option>
            {sources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
        A boundary needs at least one topic. Every draft is checked against it.
      </p>

      {state.error ? (
        <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">
          {state.message}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save memory'}</span>
      </button>
    </form>
  );
}

// An edit saves a new row and keeps the old row as superseded.
export function MemoryEditForm({
  memory,
  sources,
}: {
  memory: {
    id: string;
    brand_id: string;
    kind: MemoryKind;
    content: string;
    confidence: string;
    topics: string[];
    source_id: string | null;
  };
  sources: { id: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(editMemory, initialState);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-tagline-3 text-secondary/50 dark:text-accent/50 hover:text-primary-500">
        Edit
      </button>
    );
  }

  return (
    <form action={formAction} className="border-stroke-2 dark:border-stroke-6 mt-4 space-y-4 rounded-2xl border p-4">
      <input type="hidden" name="brandId" value={memory.brand_id} />
      <input type="hidden" name="memoryId" value={memory.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={`kind-${memory.id}`} className={labelClass}>
            Kind
          </label>
          <select id={`kind-${memory.id}`} name="kind" defaultValue={memory.kind} className="auth-form-input">
            <option value="preference">Preference</option>
            <option value="boundary">Boundary</option>
            <option value="fact">Fact</option>
            <option value="opinion">Opinion</option>
            <option value="lesson">Lesson</option>
            <option value="interaction">Interaction</option>
            <option value="event">Event</option>
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor={`confidence-${memory.id}`} className={labelClass}>
            Where it comes from
          </label>
          <select
            id={`confidence-${memory.id}`}
            name="confidence"
            defaultValue={memory.confidence}
            className="auth-form-input">
            <option value="stated">I said it</option>
            <option value="measured">A result I measured</option>
            <option value="inferred">I inferred it</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor={`content-${memory.id}`} className={labelClass}>
          One sentence
        </label>
        <textarea
          id={`content-${memory.id}`}
          name="content"
          rows={3}
          required
          maxLength={500}
          defaultValue={memory.content}
          className="auth-form-input !h-auto !rounded-2xl"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={`topics-${memory.id}`} className={labelClass}>
            Topics (comma separated)
          </label>
          <input
            id={`topics-${memory.id}`}
            name="topics"
            defaultValue={memory.topics.join(', ')}
            className="auth-form-input"
            maxLength={200}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor={`sourceId-${memory.id}`} className={labelClass}>
            Source (optional)
          </label>
          <select
            id={`sourceId-${memory.id}`}
            name="sourceId"
            defaultValue={memory.source_id ?? ''}
            className="auth-form-input">
            <option value="">My own words</option>
            {sources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
        Saving writes a new row. The old row is kept as superseded and leaves search and plans.
      </p>

      {state.error ? (
        <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
          <span>{pending ? 'Saving…' : 'Save new version'}</span>
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-white btn-md">
          <span>Cancel</span>
        </button>
      </div>
    </form>
  );
}
