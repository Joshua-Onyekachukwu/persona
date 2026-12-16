'use client';

import {
  createOutreachAction,
  logTouchAction,
  saveOpportunityAction,
  setOpportunityStatusAction,
  type ResearchState,
} from '@/app/(app)/dashboard/brands/[id]/research/actions';
import { useActionState } from 'react';

const initialState: ResearchState = {};

function Feedback({ state }: { state: ResearchState }) {
  if (state.error) {
    return <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p>;
  }
  if (state.message) {
    return <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">{state.message}</p>;
  }
  return null;
}

const labelClass = 'text-tagline-2 text-secondary dark:text-accent font-medium';

export function OpportunityForm({ brandId }: { brandId: string }) {
  const [state, formAction, pending] = useActionState(saveOpportunityAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="title" className={labelClass}>
          Opportunity
        </label>
        <input id="title" name="title" required minLength={4} maxLength={160} className="auth-form-input" placeholder="A podcast about platform reliability" />
      </div>
      <div className="space-y-2">
        <label htmlFor="sourceUrl" className={labelClass}>
          Source link
        </label>
        <input id="sourceUrl" name="sourceUrl" type="url" required className="auth-form-input" placeholder="https://example.com/the-page" />
      </div>
      <div className="space-y-2">
        <label htmlFor="reason" className={labelClass}>
          Why it fits
        </label>
        <textarea id="reason" name="reason" required minLength={8} maxLength={400} rows={3} className="auth-form-input !h-auto !rounded-2xl" />
      </div>
      <div className="space-y-2">
        <label htmlFor="pillar" className={labelClass}>
          Pillar (optional)
        </label>
        <input id="pillar" name="pillar" maxLength={80} className="auth-form-input" />
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save opportunity'}</span>
      </button>
    </form>
  );
}

export function OpportunityStatusForm({
  brandId,
  opportunityId,
  status,
}: {
  brandId: string;
  opportunityId: string;
  status: string;
}) {
  return (
    <form action={setOpportunityStatusAction} className="mt-3 flex flex-wrap items-center gap-2">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="opportunityId" value={opportunityId} />
      <label htmlFor={`status-${opportunityId}`} className="sr-only">
        Status
      </label>
      <select id={`status-${opportunityId}`} name="status" defaultValue={status} className="auth-form-input !w-auto !py-2 text-sm">
        <option value="open">Open</option>
        <option value="pursuing">Pursuing</option>
        <option value="won">Won</option>
        <option value="lost">Lost</option>
        <option value="archived">Archived</option>
      </select>
      <button type="submit" className="btn btn-white btn-sm dark:btn-transparent">
        <span>Save status</span>
      </button>
    </form>
  );
}

export function OutreachForm({
  brandId,
  people,
  personId,
}: {
  brandId: string;
  people: { id: string; name: string }[];
  personId?: string;
}) {
  const [state, formAction, pending] = useActionState(createOutreachAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor={`outreach-person-${personId ?? 'any'}`} className={labelClass}>
            Person
          </label>
          <select
            id={`outreach-person-${personId ?? 'any'}`}
            name="personId"
            defaultValue={personId ?? ''}
            className="auth-form-input">
            <option value="">No person</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={`outreach-platform-${personId ?? 'any'}`} className={labelClass}>
            Platform
          </label>
          <select
            id={`outreach-platform-${personId ?? 'any'}`}
            name="platform"
            defaultValue="linkedin"
            className="auth-form-input">
            <option value="linkedin">LinkedIn</option>
            <option value="x">X</option>
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <label htmlFor={`outreach-body-${personId ?? 'any'}`} className={labelClass}>
          Message
        </label>
        <textarea
          id={`outreach-body-${personId ?? 'any'}`}
          name="body"
          rows={4}
          required
          minLength={8}
          maxLength={3000}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder="Write the message. It waits for your approval; Persona does not send it."
        />
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-white btn-sm dark:btn-transparent disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save outreach draft'}</span>
      </button>
    </form>
  );
}

export function LogTouchForm({ brandId, personId }: { brandId: string; personId: string }) {
  const [state, formAction, pending] = useActionState(logTouchAction, initialState);

  return (
    <form action={formAction} className="mt-2 space-y-2">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="personId" value={personId} />
      <button type="submit" disabled={pending} className="btn btn-white btn-sm dark:btn-transparent disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Log a touch'}</span>
      </button>
      {state.error ? (
        <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-3 py-2 text-sm">{state.error}</p>
      ) : null}
      {state.message ? (
        <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-3 py-2 text-sm">{state.message}</p>
      ) : null}
    </form>
  );
}
