'use client';

import {
  createDraft,
  generateDraft,
  saveDraft,
  saveMetrics,
  type DraftState,
} from '@/app/(app)/dashboard/brands/[id]/content/actions';
import { useActionState, useState } from 'react';

const initialState: DraftState = {};

function Feedback({ state }: { state: DraftState }) {
  if (state.error) {
    return (
      <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">
        {state.error}
      </p>
    );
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

export function DraftComposer({
  brandId,
  planTaskId,
  platform,
  defaultBody,
}: {
  brandId: string;
  planTaskId?: string;
  platform: 'x' | 'linkedin';
  defaultBody?: string;
}) {
  const [state, formAction, pending] = useActionState(createDraft, initialState);
  const [body, setBody] = useState(defaultBody ?? '');

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      {planTaskId ? <input type="hidden" name="planTaskId" value={planTaskId} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="platform" className={labelClass}>
            Platform
          </label>
          <select id="platform" name="platform" defaultValue={platform} className="auth-form-input">
            <option value="linkedin">LinkedIn</option>
            <option value="x">X</option>
          </select>
        </div>
        <div className="space-y-2">
          <p className={labelClass}>Length</p>
          <p className="text-tagline-2 text-secondary/50 dark:text-accent/50 pt-2">
            {body.length} characters{platform === 'x' ? ' · X limit is 280' : ''}
          </p>
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="body" className={labelClass}>
          Draft
        </label>
        <textarea
          id="body"
          name="body"
          rows={7}
          required
          maxLength={3000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder="Write the post in your own voice. Persona keeps every version."
        />
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save draft'}</span>
      </button>
    </form>
  );
}

export function GenerateDraftForm({
  brandId,
  planTaskId,
  platform,
}: {
  brandId: string;
  planTaskId?: string;
  platform: 'x' | 'linkedin';
}) {
  const [state, formAction, pending] = useActionState(generateDraft, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      {planTaskId ? <input type="hidden" name="planTaskId" value={planTaskId} /> : null}
      <input type="hidden" name="platform" value={platform} />
      <button type="submit" disabled={pending} className="btn btn-primary btn-md dark:hover:btn-white disabled:opacity-60">
        <span>{pending ? 'Writing…' : 'Draft with the agent'}</span>
      </button>
      <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
        The agent reads your memory, boundaries and accepted facts. It cites the rows it used. A failed call writes
        nothing.
      </p>
      <Feedback state={state} />
    </form>
  );
}

export function DraftEditor({
  brandId,
  contentId,
  body,
  version,
}: {
  brandId: string;
  contentId: string;
  body: string;
  version: number;
}) {
  const [state, formAction, pending] = useActionState(saveDraft, initialState);
  const [value, setValue] = useState(body);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="contentId" value={contentId} />
      <input type="hidden" name="version" value={version} />
      <textarea
        name="body"
        rows={9}
        required
        maxLength={3000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="auth-form-input !h-auto !rounded-2xl"
      />
      <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
        {value.length} characters · version {version}
      </p>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-white btn-md dark:btn-transparent disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save changes'}</span>
      </button>
    </form>
  );
}

export function MetricsForm({ brandId, contentId }: { brandId: string; contentId: string }) {
  const [state, formAction, pending] = useActionState(saveMetrics, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      <input type="hidden" name="contentId" value={contentId} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            ['views', 'Views'],
            ['likes', 'Likes'],
            ['replies', 'Replies'],
            ['reposts', 'Reposts'],
          ] as const
        ).map(([name, label]) => (
          <div key={name} className="space-y-1">
            <label htmlFor={`metric-${name}`} className="text-tagline-3 text-secondary/60 dark:text-accent/60">
              {label}
            </label>
            <input
              id={`metric-${name}`}
              name={name}
              type="number"
              min={0}
              required
              defaultValue={0}
              className="auth-form-input !py-2 text-sm"
            />
          </div>
        ))}
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className="btn btn-white btn-sm dark:btn-transparent disabled:opacity-60">
        <span>{pending ? 'Saving…' : 'Save metrics'}</span>
      </button>
    </form>
  );
}

export function CopyDraftButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }}
      className="btn btn-primary btn-sm dark:hover:btn-white">
      <span>{copied ? 'Copied' : 'Copy the text'}</span>
    </button>
  );
}
