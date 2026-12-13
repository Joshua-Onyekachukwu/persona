'use client';
import { useMobileMenuContext } from '@/context/MobileMenuContext';
import { cn } from '@/utils/cn';
import Link from 'next/link';
import MenuCloseButton from './MenuCloseButton';

export interface MobileMenuItem {
  id: string;
  label: string;
  href: string;
}

export interface MobileMenuGroup {
  id: string;
  title: string;
  submenu: MobileMenuItem[];
}

const MobileMenu = ({ menuData }: { menuData: MobileMenuGroup[] }) => {
  const { isOpen, closeMenu } = useMobileMenuContext();
  const links = menuData.flatMap((group) => group.submenu);

  return (
    <aside
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      aria-hidden={!isOpen}
      className={cn(
        'dark:bg-background-8 fixed top-0 right-0 z-[9999] h-dvh w-full bg-white transition-all duration-300 sm:w-[380px] sm:rounded-l-3xl xl:hidden',
        isOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-full opacity-0',
      )}>
      <div className="flex h-full flex-col p-5 pb-8 sm:p-7 sm:pb-10">
        <div className="flex items-center justify-between">
          <Link href="/" onClick={closeMenu} className="flex items-center gap-2">
            <span className="sr-only">Persona home</span>
            <span className="bg-primary-500 flex size-8 items-center justify-center rounded-full text-sm font-semibold text-white">
              P
            </span>
            <span className="text-heading-6 text-secondary dark:text-accent font-medium">persona</span>
          </Link>
          <MenuCloseButton />
        </div>

        <nav aria-label="Site links" className="scroll-bar mt-8 min-h-0 flex-1 overflow-y-auto">
          <ul className="divide-stroke-2 dark:divide-stroke-6 divide-y">
            {links.map((link) => (
              <li key={link.id}>
                <Link
                  href={link.href}
                  onClick={closeMenu}
                  className="text-secondary dark:text-accent hover:text-primary-500 dark:hover:text-primary-500 flex min-h-14 items-center justify-between py-4 text-[17px] font-normal transition-colors duration-200">
                  {link.label}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="stroke-secondary/40 dark:stroke-accent/40 size-4">
                    <path d="M5 3L10 8L5 13" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-stroke-2 dark:border-stroke-6 mt-6 shrink-0 space-y-3 border-t pt-6">
          <Link
            href="/login"
            onClick={closeMenu}
            className="border-stroke-2 dark:border-stroke-6 text-secondary dark:text-accent hover:bg-background-2 dark:hover:bg-background-6 flex min-h-12 items-center justify-center rounded-full border text-tagline-1 font-medium transition-colors duration-200">
            Sign in
          </Link>
          <Link
            href="/signup"
            onClick={closeMenu}
            className="btn btn-md btn-primary w-full justify-center">
            <span>Get started</span>
          </Link>
        </div>
      </div>
    </aside>
  );
};

MobileMenu.displayName = 'MobileMenu';
export default MobileMenu;
