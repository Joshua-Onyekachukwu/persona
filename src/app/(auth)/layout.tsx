import authArt from '@public/images/persona/auth-art.jpg';
import Image from 'next/image';
import Link from 'next/link';
import { ReactNode } from 'react';

const points = [
  'One account holds every brand.',
  'Each brand keeps its own profile, plan and history.',
  'Nothing is public without your approval.',
];

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="bg-background-2 dark:bg-background-5 flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <div className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 grid w-full max-w-[1080px] overflow-hidden rounded-[32px] border bg-white lg:grid-cols-2">
        <div className="p-7 sm:p-10 lg:p-12">
          <Link href="/" className="mb-10 inline-flex items-center gap-2">
            <span className="bg-primary-500 flex size-8 items-center justify-center rounded-full text-sm font-semibold text-white">
              P
            </span>
            <span className="text-heading-6 text-secondary dark:text-accent font-medium">persona</span>
          </Link>
          {children}
          <Link
            href="/"
            className="text-tagline-2 text-secondary/50 dark:text-accent/50 hover:text-primary-500 mt-8 inline-block">
            ← Back to the site
          </Link>
        </div>

        <aside className="bg-background-8 relative hidden overflow-hidden lg:block">
          <Image src={authArt} alt="" fill className="object-cover opacity-90" sizes="540px" priority />
          <div className="from-background-8 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
          <div className="absolute inset-x-0 bottom-0 space-y-4 p-10">
            <p className="text-heading-5 text-accent max-w-[360px]">
              A quiet workspace for the work that should not be loud.
            </p>
            <ul className="space-y-3">
              {points.map((point) => (
                <li key={point} className="text-tagline-2 text-accent/70 flex items-start gap-3">
                  <span className="bg-ns-green mt-1.5 size-1.5 shrink-0 rounded-full" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
