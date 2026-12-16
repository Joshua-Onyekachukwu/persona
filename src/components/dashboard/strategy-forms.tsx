'use client';

import {
  addAudience,
  addGoal,
  saveStrategy,
  setPublishPolicy,
  type StrategyState,
} from '@/app/(app)/dashboard/brands/[id]/strategy/actions';
import { useActionState } from 'react';

const initialState: StrategyState = {};

function Feedback({ state }: { state: StrategyState }) {
  if (state.error) {
    return <p className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p>;
  }
  if (state.message) {
    return (
      <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">
        {state.message}
      </p>
    );
  }
  return null;
}

const labelClass = 'text-tagline-2 text-secondary dark:text-accent font-medium';

export function StrategyForm({
  brandId,
  positioning,
  pillars,
  cadence,
  note,
}: {
  brandId: string;
  positioning: string;
  pillars: string;
  cadence: string;
  note?: string;
}) {
  const [state, formAction, pending] = useActionState(saveStrategy, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="positioning" className={labelClass}>
          Positioning
        </label>
        <textarea
          id="positioning"
          name="positioning"
          rows={3}
          defaultValue={positioning}
          maxLength={600}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder="One sentence: who you help, with what, and why you."
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="pillars" className={labelClass}>
          Content pillars
        </label>
        <input
          id="pillars"
          name="pillars"
          defaultValue={pillars}
          maxLength={600}
          className="auth-form-input"
          placeholder="Reliability, team growth, platform cost"
        />
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">Up to five, separated by commas.</p>
      </div>
      <div className="space-y-2">
        <label htmlFor="cadence" className={labelClass}>
          Cadence
        </label>
        <select id="cadence" name="cadence" className="auth-form-input" defaultValue={cadence}>
          <option value="light">Light: 2 posts a week</option>
          <option value="steady">Steady: 3 to 4 posts a week</option>
          <option value="heavy">Heavy: daily</option>
        </select>
      </div>
      <div className="space-y-2">
        <label htmlFor="note" className={labelClass}>
          Change note (optional)
        </label>
        <input
          id="note"
          name="note"
          defaultValue={note ?? ''}
          maxLength={300}
          className="auth-form-input"
          placeholder="Why this changed, e.g. new role or focus"
        />
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          Saving keeps the old version in the history with this note.
        </p>
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save strategy'}</span>
      </button>
    </form>
  );
}

export function GoalForm({ brandId }: { brandId: string }) {
  const [state, formAction, pending] = useActionState(addGoal, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="goal-title" className={labelClass}>
          Goal
        </label>
        <input
          id="goal-title"
          name="title"
          required
          minLength={4}
          maxLength={200}
          className="auth-form-input"
          placeholder="Become known for platform reliability"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="metric" className={labelClass}>
            How you will know
          </label>
          <input id="metric" name="metric" maxLength={200} className="auth-form-input" placeholder="10 talks or podcasts" />
        </div>
        <div className="space-y-2">
          <label htmlFor="targetDate" className={labelClass}>
            Target date
          </label>
          <input id="targetDate" name="targetDate" type="date" className="auth-form-input" />
        </div>
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Adding…' : 'Add goal'}</span>
      </button>
    </form>
  );
}

export function AudienceForm({ brandId }: { brandId: string }) {
  const [state, formAction, pending] = useActionState(addAudience, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="audience-name" className={labelClass}>
          Audience
        </label>
        <input
          id="audience-name"
          name="name"
          required
          minLength={2}
          maxLength={80}
          className="auth-form-input"
          placeholder="Staff engineers in fintech"
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="audience-description" className={labelClass}>
          Description
        </label>
        <input
          id="audience-description"
          name="description"
          maxLength={400}
          className="auth-form-input"
          placeholder="People who own reliability for money movement."
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="audience-keywords" className={labelClass}>
          Keywords
        </label>
        <input
          id="audience-keywords"
          name="keywords"
          maxLength={300}
          className="auth-form-input"
          placeholder="reliability, payments, incident response"
        />
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Adding…' : 'Add audience'}</span>
      </button>
    </form>
  );
}

export function PolicyForm({ brandId, level }: { brandId: string; level: string }) {
  const [state, formAction, pending] = useActionState(setPublishPolicy, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="level" className={labelClass}>
          Publishing
        </label>
        <select id="level" name="level" className="auth-form-input" defaultValue={level}>
          <option value="ask">Ask me every time</option>
          <option value="paused">Pause all publishing</option>
        </select>
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          Automatic publishing stays off until a rule is saved and tested.
        </p>
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-white btn-md dark:btn-transparent disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save policy'}</span>
      </button>
    </form>
  );
}
