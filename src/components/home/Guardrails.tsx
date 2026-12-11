import RevealAnimation from '../animation/RevealAnimation';

const rules = [
  {
    title: 'Approval before publish',
    description: 'No post, comment or message leaves Persona without a recorded decision from you.',
  },
  {
    title: 'One brand, one identity',
    description: 'Each brand has its own profile, strategy, permissions and history. Data never crosses between them.',
  },
  {
    title: 'Platform rules first',
    description:
      'Where a platform API is closed, Persona prepares a draft and a manual handoff. It does not work around the rules.',
  },
  {
    title: 'No invented facts',
    description: 'Every claim in your profile links to a source you gave. Missing facts become questions, not guesses.',
  },
  {
    title: 'A real stop switch',
    description: 'You can pause autonomy per account at any time. Queued work stops before it runs.',
  },
];

const Guardrails = () => {
  return (
    <section id="guardrails" className="dark:bg-background-6 scroll-mt-28 bg-white py-[100px] lg:py-[130px] xl:py-[160px]">
      <div className="main-container">
        <div className="flex flex-col justify-between gap-12 xl:flex-row xl:gap-20">
          <div className="max-w-[520px] space-y-5">
            <RevealAnimation delay={0.1}>
              <span className="badge badge-green">Guardrails</span>
            </RevealAnimation>
            <RevealAnimation delay={0.2}>
              <h2>Autonomy with a hard edge.</h2>
            </RevealAnimation>
            <RevealAnimation delay={0.3}>
              <p>
                Persona is designed for a person who wants reach without risk. The rules below are part of the product,
                not a policy page.
              </p>
            </RevealAnimation>
            <RevealAnimation delay={0.4}>
              <div className="bg-ns-green/40 dark:bg-background-7 text-tagline-2 text-secondary dark:text-accent mt-4 rounded-2xl p-5">
                Platform limits change. Persona checks the rules for each account and shows you the limit before it
                plans the work.
              </div>
            </RevealAnimation>
          </div>
          <ul className="flex-1 space-y-3">
            {rules.map((rule, index) => (
              <RevealAnimation key={rule.title} delay={0.3 + index * 0.05}>
                <li className="border-stroke-2 dark:border-stroke-6 flex items-start gap-4 rounded-2xl border px-5 py-4">
                  <span className="bg-secondary dark:bg-accent mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full">
                    <svg viewBox="0 0 12 12" className="size-3 fill-none stroke-white dark:stroke-black" strokeWidth="2">
                      <path d="M2 6.2 4.6 8.8 10 3.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <div>
                    <p className="text-heading-6 text-secondary dark:text-accent">{rule.title}</p>
                    <p className="mt-1">{rule.description}</p>
                  </div>
                </li>
              </RevealAnimation>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Guardrails;
