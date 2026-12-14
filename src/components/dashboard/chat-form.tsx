'use client';

import { sendInstruction, type ChatState } from '@/app/(app)/dashboard/brands/[id]/chat/actions';
import { useActionState } from 'react';

const initialState: ChatState = {};

export function ChatForm({ brandId }: { brandId: string }) {
  const [state, formAction, pending] = useActionState(sendInstruction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="brandId" value={brandId} />
      <label htmlFor="instruction" className="text-tagline-2 text-secondary dark:text-accent font-medium">
        Instruction
      </label>
      <textarea
        id="instruction"
        name="instruction"
        rows={2}
        required
        maxLength={500}
        className="auth-form-input !h-auto !rounded-2xl"
        placeholder="Focus on AI engineering this month"
      />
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
        <span>{pending ? 'Applying…' : 'Send'}</span>
      </button>
    </form>
  );
}
