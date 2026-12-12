import Image from 'next/image';
import linkedinLogo from '@public/images/logos/linkedin.svg';
import xLogo from '@public/images/logos/x.svg';
import RevealAnimation from '../animation/RevealAnimation';

const platforms = [
  {
    name: 'X',
    logo: xLogo,
    label: 'Posts',
    note: 'Plan a short post for your timeline, then copy the approved text into X.',
    open: ['Plan the post in your week', 'Approve the draft'],
    manual: ['Publishing (not connected)', 'Publishing replies'],
  },
  {
    name: 'LinkedIn',
    logo: linkedinLogo,
    label: 'Member posts',
    note: 'Plan a longer post for your profile, then copy the approved text into LinkedIn.',
    open: ['Plan the post in your week', 'Approve the draft'],
    manual: ['Publishing (not connected)', 'Comments'],
  },
];

const Integration = () => {
  return (
    <section id="integrations" className="dark:bg-background-5 scroll-mt-28 py-[100px] lg:py-[130px] xl:py-[160px]">
      <div className="main-container space-y-[40px] md:space-y-[50px]">
        <div className="mx-auto max-w-[720px] space-y-5 text-center">
          <RevealAnimation delay={0.1}>
            <span className="badge badge-green">Integrations</span>
          </RevealAnimation>
          <div className="space-y-3">
            <RevealAnimation delay={0.2}>
              <h2>Two platforms. One honest limit.</h2>
            </RevealAnimation>
            <RevealAnimation delay={0.3}>
              <p>
                Persona plans for X and LinkedIn today. Publishing is not connected yet, so an approved draft is copied
                by hand until each platform app exists.
              </p>
            </RevealAnimation>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {platforms.map((platform, index) => (
            <RevealAnimation key={platform.name} delay={0.4 + index * 0.1} className="h-full">
              <article className="card-flow border-stroke-2 dark:border-stroke-6 dark:bg-background-6 flex h-full flex-col gap-7 rounded-[24px] border bg-white p-7 lg:p-9">
                <div className="flex items-start gap-4">
                  <Image src={platform.logo} alt={`${platform.name} logo`} width={48} height={48} unoptimized />
                  <div>
                    <p className="text-heading-5 text-secondary dark:text-accent">{platform.name}</p>
                    <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-1 uppercase">
                      {platform.label}
                    </p>
                  </div>
                </div>

                <p className="text-tagline-1 text-secondary/70 dark:text-accent/70 max-w-[420px]">{platform.note}</p>

                <div className="border-stroke-2 dark:border-stroke-6 mt-auto grid gap-6 border-t pt-6 sm:grid-cols-2">
                  <div className="space-y-3">
                    <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 uppercase">Works today</p>
                    <ul className="space-y-2">
                      {platform.open.map((item) => (
                        <li key={item} className="text-tagline-2 text-secondary dark:text-accent flex items-start gap-2">
                          <span className="bg-ns-green mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full">
                            <svg viewBox="0 0 12 12" className="size-2.5 fill-none stroke-black" strokeWidth="2">
                              <path d="M2 6.2 4.6 8.8 10 3.2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 uppercase">Not connected yet</p>
                    <ul className="space-y-2">
                      {platform.manual.map((item) => (
                        <li
                          key={item}
                          className="text-tagline-2 text-secondary/60 dark:text-accent/60 flex items-start gap-2">
                          <span className="border-stroke-3 dark:border-stroke-7 mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border">
                            <svg viewBox="0 0 12 12" className="size-2.5 fill-none stroke-current" strokeWidth="1.5">
                              <path d="M3 6h6M6.6 3.4 9 6l-2.4 2.6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            </RevealAnimation>
          ))}
        </div>

        <RevealAnimation delay={0.6}>
          <div className="bg-ns-green/30 dark:bg-background-7 text-tagline-2 text-secondary dark:text-accent mx-auto flex max-w-[760px] items-center justify-center gap-3 rounded-2xl px-5 py-4 text-center">
            Approved drafts are copied by hand today. When the X and LinkedIn apps are approved, the same approval sends
            the post through their APIs.
          </div>
        </RevealAnimation>
      </div>
    </section>
  );
};

export default Integration;
