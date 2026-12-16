'use client';

import { runDueNow, type CalendarState } from '@/app/(app)/dashboard/brands/[id]/calendar/actions';
import { useActionState } from 'react';

const initialState: CalendarState = {};

export function RunDueForm({ brandId }: { brandId: string }) {
  const [state, formAction, pending] = useActionState(runDueNow, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md dark:hover:btn-white disabled:opacity-60">
        <span>{pending ? 'Checking…' : 'Run due drafts now'}</span>
      </button>
      {state.error ? (
        <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p>
      ) : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">{state.message}</p>
      ) : null}
    </form>
  );
}
