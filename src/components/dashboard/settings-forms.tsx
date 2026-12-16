'use client';

import {
  deleteBrand,
  saveSettings,
  type SettingsState,
} from '@/app/(app)/dashboard/brands/[id]/settings/actions';
import { useActionState } from 'react';

const initialState: SettingsState = {};

function Feedback({ state }: { state: SettingsState }) {
  if (state.error) {
    return <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p>;
  }
  if (state.message) {
    return <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">{state.message}</p>;
  }
  return null;
}

const labelClass = 'text-tagline-2 text-secondary dark:text-accent font-medium';

export function SettingsForm({
  brandId,
  timezone,
  quietHours,
  quietStart,
  quietEnd,
  weeklyMail,
}: {
  brandId: string;
  timezone: string;
  quietHours: boolean;
  quietStart: number;
  quietEnd: number;
  weeklyMail: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveSettings, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="space-y-2">
        <label htmlFor="timezone" className={labelClass}>
          Timezone
        </label>
        <input
          id="timezone"
          name="timezone"
          required
          maxLength={80}
          defaultValue={timezone}
          className="auth-form-input"
          placeholder="Europe/London"
        />
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          Use an IANA name, for example Europe/London or Africa/Lagos.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="quietStart" className={labelClass}>
            Quiet hours start
          </label>
          <input
            id="quietStart"
            name="quietStart"
            type="number"
            min={0}
            max={23}
            defaultValue={quietStart}
            className="auth-form-input"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="quietEnd" className={labelClass}>
            Quiet hours end
          </label>
          <input
            id="quietEnd"
            name="quietEnd"
            type="number"
            min={0}
            max={23}
            defaultValue={quietEnd}
            className="auth-form-input"
          />
        </div>
      </div>

      <label className="flex items-center gap-3">
        <input type="checkbox" name="quietHours" defaultChecked={quietHours} className="size-4" />
        <span className="text-tagline-2 text-secondary dark:text-accent">Hold automatic actions during quiet hours</span>
      </label>
      <label className="flex items-center gap-3">
        <input type="checkbox" name="weeklyMail" defaultChecked={weeklyMail} className="size-4" />
        <span className="text-tagline-2 text-secondary dark:text-accent">Send the weekly review by mail when mail is set up</span>
      </label>

      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save settings'}</span>
      </button>
    </form>
  );
}

export function DeleteBrandForm({ brandId, brandName }: { brandId: string; brandName: string }) {
  const [state, formAction, pending] = useActionState(deleteBrand, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <p className="text-tagline-2 text-secondary/70 dark:text-accent/70">
        This removes {brandName} and every row that belongs to it: profile, memory, plans, drafts, people, reports and
        accounts. It cannot be undone.
      </p>
      <div className="space-y-2">
        <label htmlFor="confirm" className={labelClass}>
          Type DELETE to confirm
        </label>
        <input id="confirm" name="confirm" required className="auth-form-input max-w-[220px]" autoComplete="off" />
      </div>
      <Feedback state={state} />
      <button
        type="submit"
        disabled={pending}
        className="btn btn-md bg-ns-red text-secondary disabled:opacity-60">
        <span>{pending ? 'Deleting…' : 'Delete this brand'}</span>
      </button>
    </form>
  );
}
