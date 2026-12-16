'use client';

import {
  connectAccount,
  pauseAccount,
  removeAccount,
  type AccountState,
} from '@/app/(app)/dashboard/brands/[id]/accounts/actions';
import { useActionState } from 'react';

const initialState: AccountState = {};

function Feedback({ state }: { state: AccountState }) {
  if (state.error) {
    return <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">{state.error}</p>;
  }
  if (state.message) {
    return <p role="status" className="bg-ns-green-light text-secondary rounded-xl px-4 py-3 text-sm">{state.message}</p>;
  }
  return null;
}

const labelClass = 'text-tagline-2 text-secondary dark:text-accent font-medium';

export function ConnectAccountForm({
  brandId,
  defaultPlatform,
}: {
  brandId: string;
  defaultPlatform?: string;
}) {
  const [state, formAction, pending] = useActionState(connectAccount, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="platform" className={labelClass}>
            Platform
          </label>
          <select id="platform" name="platform" defaultValue={defaultPlatform ?? 'linkedin'} className="auth-form-input">
            <option value="linkedin">LinkedIn</option>
            <option value="x">X</option>
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="handle" className={labelClass}>
            Handle
          </label>
          <input id="handle" name="handle" required maxLength={80} className="auth-form-input" placeholder="your-handle" />
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="token" className={labelClass}>
          Access token
        </label>
        <input
          id="token"
          name="token"
          type="password"
          required
          minLength={8}
          maxLength={4000}
          autoComplete="off"
          className="auth-form-input"
          placeholder="Paste the token from the platform app"
        />
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          The token is encrypted on the server and never shown again. It is not written to a log or the browser.
        </p>
      </div>
      <div className="space-y-2">
        <label htmlFor="scopes" className={labelClass}>
          Scopes (optional)
        </label>
        <input id="scopes" name="scopes" maxLength={300} className="auth-form-input" placeholder="w_member_social" />
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save the account'}</span>
      </button>
    </form>
  );
}

export function AccountActions({
  brandId,
  accountId,
  paused,
}: {
  brandId: string;
  accountId: string;
  paused: boolean;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <form action={pauseAccount}>
        <input type="hidden" name="brandId" value={brandId} />
        <input type="hidden" name="accountId" value={accountId} />
        <input type="hidden" name="paused" value={paused ? 'false' : 'true'} />
        <button type="submit" className="btn btn-white btn-sm dark:btn-transparent">
          <span>{paused ? 'Resume account' : 'Pause account'}</span>
        </button>
      </form>
      <form action={removeAccount}>
        <input type="hidden" name="brandId" value={brandId} />
        <input type="hidden" name="accountId" value={accountId} />
        <button type="submit" className="text-tagline-2 text-secondary/50 dark:text-accent/50">
          Disconnect and remove the token
        </button>
      </form>
    </div>
  );
}
