'use client';

import { fillOnboardingProfile, type OnboardingState } from '@/app/(app)/dashboard/brands/[id]/onboarding/actions';
import { useActionState } from 'react';

const initialState: OnboardingState = {};

const labelClass = 'text-tagline-2 text-secondary dark:text-accent font-medium';

const kindCopy = {
  personal: {
    about: 'Who are you and what do you do?',
    aboutPlaceholder: 'I am a platform engineer. I help small teams run reliable cloud services.',
  },
  company: {
    about: 'What does the company do?',
    aboutPlaceholder: 'We build scheduling software for clinics. We help small teams fill open shifts.',
  },
  community: {
    about: 'What is the community about?',
    aboutPlaceholder: 'We run a meetup for people who build with AI in Lagos. We share talks and workshops.',
  },
} as const;

export default function OnboardingForm({ brandId, kind }: { brandId: string; kind: 'personal' | 'company' | 'community' }) {
  const [state, formAction, pending] = useActionState(fillOnboardingProfile, initialState);
  const copy = kindCopy[kind];

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="brandId" value={brandId} />

      <div className="space-y-2">
        <label htmlFor="about" className={labelClass}>
          {copy.about} <span className="text-secondary/50 dark:text-accent/50">(required)</span>
        </label>
        <textarea
          id="about"
          name="about"
          rows={4}
          required
          minLength={20}
          maxLength={4000}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder={copy.aboutPlaceholder}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="proof" className={labelClass}>
          Proof: wins, projects or work
        </label>
        <textarea
          id="proof"
          name="proof"
          rows={4}
          maxLength={4000}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder={'One per line.\nLed a migration of 12 services to managed Postgres.\nWrote the internal runbook for incident reviews.'}
        />
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          Each line becomes a claim you accept or reject. Numbers stay exactly as you write them.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="audience" className={labelClass}>
            Who do you want to reach?
          </label>
          <textarea
            id="audience"
            name="audience"
            rows={3}
            maxLength={1000}
            className="auth-form-input !h-auto !rounded-2xl"
            placeholder="CTOs and platform leads at small software teams."
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="goal" className={labelClass}>
            What do you want from content?
          </label>
          <textarea
            id="goal"
            name="goal"
            rows={3}
            maxLength={500}
            className="auth-form-input !h-auto !rounded-2xl"
            placeholder="Three discovery calls in the next two months."
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="voice" className={labelClass}>
          How do you write?
        </label>
        <textarea
          id="voice"
          name="voice"
          rows={2}
          maxLength={1000}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder="Short sentences. Direct. No hype. No emoji."
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="boundaries" className={labelClass}>
          Topics to stay away from
        </label>
        <textarea
          id="boundaries"
          name="boundaries"
          rows={2}
          maxLength={2000}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder={'One per line.\nNo politics'}
        />
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          Each line becomes a boundary row. Every draft is checked against it.
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="links" className={labelClass}>
          Links to your work
        </label>
        <textarea
          id="links"
          name="links"
          rows={3}
          maxLength={1500}
          className="auth-form-input !h-auto !rounded-2xl"
          placeholder={'One URL per line, up to 5.\nhttps://your-site.com\nhttps://github.com/your-name\nhttps://www.linkedin.com/in/your-name'}
        />
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          Persona reads public pages and GitHub profiles (profile and recent public repos) to fill the profile.
          LinkedIn, X and other login-walled sites do not allow automatic reads, so those links are saved but not
          read. Add the details you want from them in Proof above.
        </p>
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

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary btn-md disabled:opacity-60">
          <span>{pending ? 'Filling the profile…' : 'Fill the profile'}</span>
        </button>
        <p className="text-tagline-3 text-secondary/50 dark:text-accent/50">
          {pending
            ? 'Persona is reading the links and filling the profile. This can take up to 30 seconds.'
            : 'No post is sent anywhere.'}
        </p>
      </div>
    </form>
  );
}
