'use client';

import { saveProfile, type FormState } from '@/app/(app)/dashboard/brands/[id]/actions';
import { useActionState } from 'react';

const initialState: FormState = {};

export default function ProfileSummaryForm({
  brandId,
  summary,
  voiceNotes,
}: {
  brandId: string;
  summary: string;
  voiceNotes: string;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="summary" className="text-tagline-2 text-secondary dark:text-accent font-medium">
          Summary
        </label>
        <textarea
          id="summary"
          name="summary"
          rows={4}
          defaultValue={summary}
          maxLength={2000}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder="What you do, for whom, and the work you are proud of."
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="voiceNotes" className="text-tagline-2 text-secondary dark:text-accent font-medium">
          Voice notes
        </label>
        <textarea
          id="voiceNotes"
          name="voiceNotes"
          rows={3}
          defaultValue={voiceNotes}
          maxLength={2000}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder="How you write: short sentences, no hype, plain words."
        />
      </div>
      {state.error ? <p className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p> : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">
          {state.message}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save profile'}</span>
      </button>
    </form>
  );
}
