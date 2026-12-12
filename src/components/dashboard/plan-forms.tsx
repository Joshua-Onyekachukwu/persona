'use client';

import { generatePlan, type PlanState } from '@/app/(app)/dashboard/brands/[id]/plan/actions';
import { useActionState } from 'react';

const initialState: PlanState = {};

export function GeneratePlanForm({ brandId, label }: { brandId: string; label: string }) {
  const [state, formAction, pending] = useActionState(generatePlan, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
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
        <span>{pending ? 'Building the week…' : label}</span>
      </button>
    </form>
  );
}
