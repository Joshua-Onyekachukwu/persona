'use client';

import {
  savePeople,
  savePersonStageAction,
  watchPillars,
  type ResearchState,
} from '@/app/(app)/dashboard/brands/[id]/research/actions';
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

export function PersonStageForm({
  brandId,
  personId,
  stage,
  nextStep,
}: {
  brandId: string;
  personId: string;
  stage: string;
  nextStep: string | null;
}) {
  const [state, formAction, pending] = useActionState(savePersonStageAction, initialState);

  return (
    <form action={formAction} className="mt-3 space-y-2">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="personId" value={personId} />
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`stage-${personId}`} className="sr-only">
          Stage
        </label>
        <select
          id={`stage-${personId}`}
          name="stage"
          defaultValue={stage}
          className="auth-form-input !w-auto !py-2 text-sm">
          <option value="found">Found</option>
          <option value="contacted">Contacted</option>
          <option value="replied">Replied</option>
          <option value="warm">Warm</option>
          <option value="dormant">Dormant</option>
        </select>
        <label htmlFor={`nextStep-${personId}`} className="sr-only">
          Next step
        </label>
        <input
          id={`nextStep-${personId}`}
          name="nextStep"
          defaultValue={nextStep ?? ''}
          maxLength={200}
          placeholder="Next step, e.g. reply to her post"
          className="auth-form-input max-w-[260px] flex-1 !py-2 text-sm"
        />
        <button type="submit" disabled={pending} className="btn btn-white btn-sm dark:btn-transparent disabled:opacity-60">
          <span>{pending ? 'Saving…' : 'Save stage'}</span>
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-3 py-2 text-sm">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-3 py-2 text-sm">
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
