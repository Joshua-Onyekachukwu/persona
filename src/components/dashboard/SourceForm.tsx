'use client';

import { addSource, type FormState } from '@/app/(app)/dashboard/brands/[id]/actions';
import { useActionState, useState } from 'react';

const initialState: FormState = {};

export default function SourceForm({ brandId }: { brandId: string }) {
  const [state, formAction, pending] = useActionState(addSource, initialState);
  const [kind, setKind] = useState<'url' | 'text'>('url');

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="kind" value={kind} />
      <div className="flex gap-2">
        {(['url', 'text'] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setKind(option)}
            className={
              kind === option
                ? 'btn btn-secondary btn-sm'
                : 'btn btn-white btn-sm dark:btn-transparent'
            }>
            <span>{option === 'url' ? 'Link' : 'Pasted text'}</span>
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <label htmlFor="title" className="text-tagline-2 text-secondary dark:text-accent font-medium">
          Title
        </label>
        <input id="title" name="title" maxLength={160} className="auth-form-input" placeholder="CV, project page, talk" />
      </div>
      {kind === 'url' ? (
        <div className="space-y-2">
          <label htmlFor="url" className="text-tagline-2 text-secondary dark:text-accent font-medium">
            URL
          </label>
          <input
            id="url"
            name="url"
            type="url"
            className="auth-form-input"
            placeholder="https://example.com/about"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor="rawText" className="text-tagline-2 text-secondary dark:text-accent font-medium">
            Text
          </label>
          <textarea
            id="rawText"
            name="rawText"
            rows={5}
            maxLength={20000}
            className="auth-form-input !h-auto !rounded-2xl"
            placeholder="Paste a bio, a CV section or a project summary."
          />
        </div>
      )}
      {state.error ? <p className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p> : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">
          {state.message}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Adding…' : 'Add source'}</span>
      </button>
    </form>
  );
}
