'use client';

import { addClaim, type FormState } from '@/app/(app)/dashboard/brands/[id]/actions';
import { useActionState } from 'react';

const initialState: FormState = {};

const categories = [
  ['role', 'Role'],
  ['project', 'Project'],
  ['win', 'Win'],
  ['skill', 'Skill'],
  ['writing', 'Writing'],
  ['other', 'Other'],
] as const;

export default function ClaimForm({
  brandId,
  sources,
}: {
  brandId: string;
  sources: { id: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(addClaim, initialState);

  if (sources.length === 0) {
    return (
      <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">
        Add a source first. A claim needs a source before you can accept it.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="claim" className="text-tagline-2 text-secondary dark:text-accent font-medium">
          Claim
        </label>
        <textarea
          id="claim"
          name="claim"
          rows={3}
          required
          minLength={8}
          maxLength={500}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder="Led the payments platform rewrite for 2 million users."
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="category" className="text-tagline-2 text-secondary dark:text-accent font-medium">
            Category
          </label>
          <select id="category" name="category" className="auth-form-input" defaultValue="role">
            {categories.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="sourceId" className="text-tagline-2 text-secondary dark:text-accent font-medium">
            Source
          </label>
          <select id="sourceId" name="sourceId" className="auth-form-input" required>
            <option value="">Choose a source</option>
            {sources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {state.error ? <p className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p> : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">
          {state.message}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Adding…' : 'Add claim'}</span>
      </button>
    </form>
  );
}
