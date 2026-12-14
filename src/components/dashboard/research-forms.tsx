'use client';

import { savePeople, watchPillars, type ResearchState } from '@/app/(app)/dashboard/brands/[id]/research/actions';
import { useActionState } from 'react';

const initialState: ResearchState = {};

export function FindPeopleForm({ brandId, topic }: { brandId: string; topic: string }) {
  const [state, formAction, pending] = useActionState(savePeople, initialState);

  return (
    <form action={formAction} className="mt-4 space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="topic" value={topic} />
      <button type="submit" disabled={pending} className="btn btn-white btn-md dark:btn-transparent disabled:opacity-60">
        <span>{pending ? 'Looking…' : 'Find people for this topic'}</span>
      </button>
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
    </form>
  );
}

export function WatchPillarsForm({ brandId }: { brandId: string }) {
  const [state, formAction, pending] = useActionState(watchPillars, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      <button type="submit" disabled={pending} className="btn btn-white btn-md dark:btn-transparent disabled:opacity-60">
        <span>{pending ? 'Checking…' : 'Run today’s pillar watch'}</span>
      </button>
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
    </form>
  );
}
