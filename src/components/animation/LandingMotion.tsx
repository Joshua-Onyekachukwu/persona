'use client';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect } from 'react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

type FlowMode = 'up' | 'left' | 'right' | 'scale' | 'line' | 'parallax';

function normalizeMode(value: string | undefined): FlowMode {
  if (value === 'left' || value === 'right' || value === 'scale' || value === 'line' || value === 'parallax') {
    return value;
  }
  return 'up';
}

function startState(mode: FlowMode, compact: boolean): gsap.TweenVars {
  if (compact && mode !== 'line' && mode !== 'parallax') {
    return { opacity: 0, y: 22 };
  }
  switch (mode) {
    case 'left':
      return { opacity: 0, x: -56, filter: 'blur(10px)' };
    case 'right':
      return { opacity: 0, x: 56, filter: 'blur(10px)' };
    case 'scale':
      return { opacity: 0, y: 44, scale: 0.96, filter: 'blur(12px)' };
    case 'line':
      return { opacity: 1, scaleX: 0, transformOrigin: 'left center' };
    default:
      return { opacity: 0, y: 36, filter: 'blur(8px)' };
  }
}

function endState(mode: FlowMode, compact: boolean): gsap.TweenVars {
  if (compact && mode !== 'line' && mode !== 'parallax') {
    return { opacity: 1, y: 0 };
  }
  switch (mode) {
    case 'left':
    case 'right':
      return { opacity: 1, x: 0, filter: 'blur(0px)' };
    case 'scale':
      return { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' };
    case 'line':
      return { scaleX: 1 };
    default:
      return { opacity: 1, y: 0, filter: 'blur(0px)' };
  }
}

// Scroll-driven motion for the landing sections. Server markup adds
// `data-flow` (mode) and `data-flow-delay` (seconds) to an element; an element
// with `data-flow="parallax"` drifts with the scroll. The hidden start state is
// only set in the browser, so content stays readable without JavaScript and the
// server and client markup stay identical. Narrow screens get a short rise
// only, with no blur and no side slide.
const LandingMotion = () => {
  useEffect(() => {
    const media = gsap.matchMedia();

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const compact = window.matchMedia('(max-width: 767px)').matches;
      const items = gsap.utils.toArray<HTMLElement>('[data-flow]');

      items.forEach((element) => {
        const mode = normalizeMode(element.dataset.flow);
        const delay = Number(element.dataset.flowDelay ?? 0);

        if (mode === 'parallax') {
          gsap.fromTo(
            element,
            { yPercent: -4, scale: 1.06 },
            {
              yPercent: 4,
              scale: 1.06,
              ease: 'none',
              scrollTrigger: {
                trigger: element.parentElement ?? element,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            },
          );
          return;
        }

        gsap.fromTo(element, startState(mode, compact), {
          ...endState(mode, compact),
          duration: mode === 'line' ? 1.1 : compact ? 0.65 : 0.85,
          delay: Number.isFinite(delay) ? delay : 0,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: element,
            start: 'top 88%',
            once: true,
          },
        });
      });
    });

    return () => media.revert();
  }, []);

  return null;
};

export default LandingMotion;
