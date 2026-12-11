import { ReactNode } from 'react';

export default function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="bg-background-2 dark:bg-background-5 min-h-screen">{children}</div>;
}
