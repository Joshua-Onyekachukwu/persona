'use client';

import { addMemory, type MemoryState } from '@/app/(app)/dashboard/brands/[id]/memory/actions';
import { useActionState } from 'react';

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
