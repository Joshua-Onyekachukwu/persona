import Link from 'next/link';
import { ReactNode } from 'react';

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="bg-background-2 dark:bg-background-5 flex min-h-screen flex-col items-center justify-center px-5 py-16">
      <Link href="/" className="mb-8 flex items-center gap-2">
        <span className="bg-primary-500 flex size-8 items-center justify-center rounded-full text-sm font-semibold text-white">
          P
        </span>
        <span className="text-heading-6 text-secondary dark:text-accent font-medium">persona</span>
      </Link>
      <div className="w-full max-w-[440px]">{children}</div>
      <Link href="/" className="text-tagline-2 text-secondary/60 dark:text-accent/60 hover:text-primary-500 mt-8">
        Back to the site
      </Link>
    </main>
  );
}
