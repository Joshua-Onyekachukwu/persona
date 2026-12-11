'use client';

import { createBrand, type BrandState } from '@/app/(app)/dashboard/actions';
import { useActionState } from 'react';

const initialState: BrandState = {};

const CreateBrandForm = () => {
  const [state, formAction, pending] = useActionState(createBrand, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="name" className="text-tagline-2 text-secondary dark:text-accent font-medium">
          Brand name
        </label>
        <input
          id="name"
          name="name"
          required
          minLength={2}
          maxLength={60}
          className="auth-form-input"
          placeholder="Your name, or the name of the work"
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="kind" className="text-tagline-2 text-secondary dark:text-accent font-medium">
          Kind
        </label>
        <select id="kind" name="kind" className="auth-form-input" defaultValue="personal">
          <option value="personal">Personal</option>
          <option value="company">Company</option>
          <option value="community">Community</option>
        </select>
      </div>
      {state.error ? (
        <p role="alert" className="bg-ns-red/40 text-secondary rounded-xl px-4 py-3 text-sm">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-primary btn-md w-full disabled:opacity-60">
        <span>{pending ? 'Creating…' : 'Create brand'}</span>
      </button>
      <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
        Each brand has its own profile, plan and connected accounts. Data never crosses between brands.
      </p>
    </form>
  );
};

export default CreateBrandForm;
