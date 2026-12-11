'use client';

import RevealAnimation from '@/components/animation/RevealAnimation';
import { site } from '@/config/site';
import { MobileMenuProvider } from '@/context/MobileMenuContext';
import { useNavbarScroll } from '@/hooks/useScrollHeader';
import { cn } from '@/utils/cn';
import Link from 'next/link';
import MobileMenu from '../mobile-menu/MobileMenu';
import MobileMenuButton from '../mobile-menu/MobileMenuButton';
import { mobileMenuData } from './data';

const navLinks = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Guardrails', href: '#guardrails' },
  { label: 'FAQ', href: '#faq' },
];

const Wordmark = () => (
  <Link href="/" className="flex items-center gap-2 pl-3">
    <span className="sr-only">Persona home</span>
    <span className="bg-primary-500 flex size-8 items-center justify-center rounded-full text-sm font-semibold text-white">
      P
    </span>
    <span className="text-heading-6 text-secondary dark:text-accent font-medium">persona</span>
  </Link>
);

const Navbar = () => {
  const { isScrolled } = useNavbarScroll(150);

  return (
    <MobileMenuProvider>
      <header
        className={cn(
          'lp:!max-w-[1290px] fixed top-5 left-1/2 z-50 mx-auto w-full max-w-[350px] -translate-x-1/2 transition-all duration-500 min-[425px]:max-w-[375px] min-[500px]:max-w-[450px] sm:max-w-[540px] md:max-w-[720px] lg:max-w-[960px] xl:max-w-[1140px]',
          isScrolled && 'top-2',
        )}>
        <RevealAnimation direction="up" offset={100} delay={0.1} instant>
          <div className="border-stroke-2 dark:border-stroke-6 bg-accent dark:bg-background-9 mx-auto flex items-center justify-between rounded-full border px-2.5 py-2.5">
            <Wordmark />
            <nav className="hidden items-center xl:flex">
              <ul className="flex items-center gap-1">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-tagline-1 text-secondary/60 hover:text-secondary dark:text-accent/60 dark:hover:text-accent rounded-full border border-transparent px-4 py-2 font-normal transition-all duration-200">
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href={site.github}
                    target="_blank"
                    rel="noreferrer"
                    className="text-tagline-1 text-secondary/60 hover:text-secondary dark:text-accent/60 dark:hover:text-accent rounded-full border border-transparent px-4 py-2 font-normal transition-all duration-200">
                    GitHub
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="text-tagline-1 text-secondary/60 hover:text-secondary dark:text-accent/60 dark:hover:text-accent rounded-full border border-transparent px-4 py-2 font-normal transition-all duration-200">
                    Sign in
                  </Link>
                </li>
              </ul>
            </nav>
            <div className="hidden items-center justify-center pr-1 xl:flex">
              <Link
                href={site.github}
                target="_blank"
                rel="noreferrer"
                className="btn btn-md btn-primary hover:btn-white-dark dark:hover:btn-white">
                <span>Follow the build</span>
              </Link>
            </div>
            <MobileMenuButton />
          </div>
        </RevealAnimation>
      </header>
      <MobileMenu menuData={mobileMenuData} />
    </MobileMenuProvider>
  );
};

Navbar.displayName = 'Navbar';
export default Navbar;
