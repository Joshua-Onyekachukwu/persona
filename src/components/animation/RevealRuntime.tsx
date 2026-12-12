'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

// Arms every [data-reveal] element that is below the fold, then adds
// `is-visible` when it scrolls into view. Elements already on screen stay as
// they are, so nothing flashes and nothing waits for a scroll it cannot make.
const RevealRuntime = () => {
  const pathname = usePathname();

  useEffect(() => {
    // The CSS turns the transition off under prefers-reduced-motion, so the
    // runtime can mark every element the same way for those users too.
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }
          const element = entry.target as HTMLElement;
          element.classList.remove('is-armed');
          element.classList.add('is-visible');
          observer.unobserve(element);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );

    elements.forEach((element) => {
      if (element.classList.contains('is-visible')) {
        return;
      }
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        element.classList.add('is-visible');
        return;
      }
      element.classList.add('is-armed');
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, [pathname]);

  return null;
};

export default RevealRuntime;
