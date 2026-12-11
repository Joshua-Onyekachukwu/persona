'use client';

import { signIn, signUp, type AuthState } from '@/app/(auth)/actions';
import Link from 'next/link';
import { useActionState } from 'react';

const initialState: AuthState = {};

const AuthForm = ({ mode, next }: { mode: 'login' | 'signup'; next?: string }) => {
  const action = mode === 'login' ? signIn : signUp;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <div className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 rounded-3xl border bg-white p-8 sm:p-10">
      <h1 className="text-heading-4">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
      <p className="mt-2 mb-8">
        {mode === 'login'
          ? 'Sign in to open your brands and plans.'
          : 'One account. One brand to start. More later.'}
      </p>

      <form action={formAction} className="space-y-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <div className="space-y-2">
          <label htmlFor="email" className="text-tagline-2 text-secondary dark:text-accent font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="auth-form-input"
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="password" className="text-tagline-2 text-secondary dark:text-accent font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={8}
            className="auth-form-input"
            placeholder="At least 8 characters"
          />
        </div>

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

        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full disabled:opacity-60">
          <span>{pending ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</span>
        </button>
      </form>

      <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-6 text-center">
        {mode === 'login' ? (
          <>
            New here?{' '}
            <Link href="/signup" className="text-primary-500 hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <Link href="/login" className="text-primary-500 hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
};

export default AuthForm;
