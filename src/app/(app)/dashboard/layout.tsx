import { signOut } from '@/app/(auth)/actions';
import ThemeToggle from '@/components/shared/ThemeToggle';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ReactNode } from 'react';

export default async function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 border-b bg-white">
        <div className="main-container flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2">
              <span className="bg-primary-500 flex size-8 items-center justify-center rounded-full text-sm font-semibold text-white">
                P
              </span>
              <span className="text-heading-6 text-secondary dark:text-accent font-medium">persona</span>
            </Link>
            <span className="text-tagline-3 text-secondary/40 dark:text-accent/40 hidden sm:inline">Workspace</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-tagline-2 text-secondary/60 dark:text-accent/60 hidden md:inline">{user.email}</span>
            <ThemeToggle variant="inline" />
            <Link href="/" className="text-tagline-2 text-secondary/60 dark:text-accent/60 hover:text-primary-500">
              Site
            </Link>
            <form action={signOut}>
              <button type="submit" className="btn btn-white btn-sm dark:btn-transparent">
                <span>Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="main-container py-10">{children}</main>
    </div>
  );
}
