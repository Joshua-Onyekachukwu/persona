'use client';

import RevealAnimation from '../animation/RevealAnimation';
import Marquee from 'react-fast-marquee';

const platforms = [
  { mark: 'X', name: 'X', note: 'Post and reply, where the API allows it.', tone: 'bg-secondary text-accent' },
  {
    mark: 'in',
    name: 'LinkedIn',
    note: 'Member posts with an approved app. No people search.',
    tone: 'bg-ns-cyan text-secondary',
  },
  { mark: 'GH', name: 'GitHub', note: 'Profile and repositories, read with OAuth.', tone: 'bg-background-4 text-secondary' },
  { mark: '↧', name: 'Tavily', note: 'Web research for people and context.', tone: 'bg-ns-yellow text-secondary' },
  { mark: '↗', name: 'Handoff', note: 'A copy-ready draft when an API is closed.', tone: 'bg-ns-green text-secondary' },
];

const Integration = () => {
  return (
    <section id="integrations" className="dark:bg-background-5 scroll-mt-28 py-[100px] lg:py-[130px] xl:py-[160px]">
      <div className="main-container space-y-[40px] md:space-y-[50px]">
        <div className="mx-auto max-w-[760px] space-y-5 text-center">
          <RevealAnimation delay={0.1}>
            <span className="badge badge-green">Integrations</span>
          </RevealAnimation>
          <div className="space-y-3">
            <RevealAnimation delay={0.2}>
              <h2>Works where you work.</h2>
            </RevealAnimation>
            <RevealAnimation delay={0.3}>
              <p>
                Each platform has its own rules. Persona learns them, uses what is open, and hands you a draft where
                the door is closed.
              </p>
            </RevealAnimation>
          </div>
        </div>

        <RevealAnimation delay={0.4}>
          <div className="[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <Marquee speed={35} pauseOnHover gradient={false} autoFill>
              {platforms.map((platform) => (
                <article
                  key={platform.name}
                  className="border-stroke-2 dark:border-stroke-6 dark:bg-background-6 mx-3 flex w-[320px] items-start gap-4 rounded-2xl border bg-white p-5">
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-semibold ${platform.tone}`}>
                    {platform.mark}
                  </span>
                  <div>
                    <p className="text-heading-6 text-secondary dark:text-accent">{platform.name}</p>
                    <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-1">{platform.note}</p>
                  </div>
                </article>
              ))}
            </Marquee>
          </div>
        </RevealAnimation>
      </div>
    </section>
  );
};

export default Integration;
