'use client';

import {
  saveMode,
  savePermission,
  savePaused,
  type AutonomyState,
} from '@/app/(app)/dashboard/brands/[id]/autonomy/actions';
import { useActionState } from 'react';

const initialState: AutonomyState = {};

function Feedback({ state }: { state: AutonomyState }) {
  if (state.error) {
    return <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p>;
  }
  if (state.message) {
    return <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">{state.message}</p>;
  }
  return null;
}

const labelClass = 'text-tagline-2 text-secondary dark:text-accent font-medium';

export function ModeForm({
  brandId,
  mode,
  canAutonomous,
}: {
  brandId: string;
  mode: string;
  canAutonomous: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveMode, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="mode" className={labelClass}>
          Mode
        </label>
        <select id="mode" name="mode" defaultValue={mode} className="auth-form-input">
          <option value="review">Review: ask before every public action</option>
          <option value="supervised">Supervised: ask for public actions, draft alone</option>
          <option value="autonomous" disabled={!canAutonomous}>
            Autonomous: run inside the saved limits
          </option>
        </select>
        {!canAutonomous ? (
          <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
            Autonomous mode opens after 20 clean model drafts are approved. The evidence is below.
          </p>
        ) : null}
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save mode'}</span>
      </button>
    </form>
  );
}

export function PauseForm({ brandId, paused }: { brandId: string; paused: boolean }) {
  return (
    <form action={savePaused} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="paused" value={paused ? 'false' : 'true'} />
      <span className={paused ? 'badge badge-yellow' : 'badge badge-green'}>
        {paused ? 'Paused' : 'Running'}
      </span>
      <button type="submit" className="btn btn-white btn-md dark:btn-transparent">
        <span>{paused ? 'Resume the brand' : 'Pause the brand'}</span>
      </button>
      <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
        Pause keeps queued work. Resume puts it back in the queue.
      </p>
    </form>
  );
}

export function PermissionForm({
  brandId,
  action,
  label,
  value,
  daily,
  weekly,
}: {
  brandId: string;
  action: string;
  label: string;
  value: string;
  daily?: number;
  weekly?: number;
}) {
  const [state, formAction, pending] = useActionState(savePermission, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="action" value={action} />
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor={`value-${action}`} className="sr-only">
            {label} permission
          </label>
          <select id={`value-${action}`} name="value" defaultValue={value} className="auth-form-input !w-auto !py-2 text-sm">
            <option value="auto">Auto</option>
            <option value="ask">Ask</option>
            <option value="off">Off</option>
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={`daily-${action}`} className="text-tagline-3 text-secondary/50 dark:text-accent/50">
            Daily limit
          </label>
          <input
            id={`daily-${action}`}
            name="daily"
            type="number"
            min={0}
            max={1000}
            defaultValue={daily ?? ''}
            className="auth-form-input !w-[110px] !py-2 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={`weekly-${action}`} className="text-tagline-3 text-secondary/50 dark:text-accent/50">
            Weekly limit
          </label>
          <input
            id={`weekly-${action}`}
            name="weekly"
            type="number"
            min={0}
            max={1000}
            defaultValue={weekly ?? ''}
            className="auth-form-input !w-[110px] !py-2 text-sm"
          />
        </div>
        <button type="submit" disabled={pending} className="btn btn-white btn-sm dark:btn-transparent disabled:opacity-60">
          <span>{pending ? 'Saving…' : 'Save'}</span>
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-3 py-2 text-sm">{state.error}</p>
      ) : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-3 py-2 text-sm">{state.message}</p>
      ) : null}
    </form>
  );
}
