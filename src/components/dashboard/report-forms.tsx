'use client';

import {
  runDailyLine,
  runMonthlyCheck,
  runWeeklyReview,
  type ReportState,
} from '@/app/(app)/dashboard/brands/[id]/reports/actions';
import { useActionState } from 'react';

const initialState: ReportState = {};

function Feedback({ state }: { state: ReportState }) {
  if (state.error) {
    return <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p>;
  }
  if (state.message) {
    return <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">{state.message}</p>;
  }
  return null;
}

export function RunReportForm({
  brandId,
  kind,
  label,
}: {
  brandId: string;
  kind: 'daily' | 'weekly' | 'monthly';
  label: string;
}) {
  const action = kind === 'daily' ? runDailyLine : kind === 'weekly' ? runWeeklyReview : runMonthlyCheck;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      <button type="submit" disabled={pending} className="btn btn-white btn-md dark:btn-transparent disabled:opacity-60">
        <span>{pending ? 'Building…' : label}</span>
      </button>
      <Feedback state={state} />
    </form>
  );
}
