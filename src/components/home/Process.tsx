const steps = [
  {
    stepNumber: 'Step 1',
    iconClass: 'ns-shape-35',
    title: 'Write your story',
    description:
      'Add your profile, a source for each claim and the goal you want to reach. Missing facts become questions, not guesses.',
  },
  {
    stepNumber: 'Step 2',
    iconClass: 'ns-shape-12',
    title: 'Get your week',
    description:
      'Persona turns the saved goal into a short plan and prepares the research, drafts and follow-ups. Each task says why it belongs.',
  },
  {
    stepNumber: 'Step 3',
    iconClass: 'ns-shape-6',
    title: 'Approve what goes out',
    description:
      'Every public step waits for your decision. Approve, edit or reject a draft. The next plan leaves out what you rejected.',
  },
];

const Process = () => {
  return (
    <section id="how-it-works" className="dark:bg-background-5 scroll-mt-28 py-[100px] lg:py-[130px] xl:py-[160px]">
      <div className="main-container">
        <div className="space-y-[50px] xl:space-y-[70px]">
          <div className="mx-auto w-full max-w-[736px] space-y-5 text-center">
            <div data-flow="up">
              <span className="badge badge-green">How it works</span>
            </div>
            <div className="space-y-3">
              <h2 data-flow="up" data-flow-delay={0.08}>
                Three steps, then it runs.
              </h2>
              <p data-flow="up" data-flow-delay={0.16}>
                Set it up once. After that, Persona keeps the plan, research and drafts moving, and reports back.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-stretch justify-center gap-4" role="list">
            {steps.map((step, index) => (
              <article
                key={step.stepNumber}
                role="listitem"
                data-flow="scale"
                data-flow-delay={0.1 + index * 0.12}
                className="dark:bg-background-6 relative h-full w-full max-w-[403px] overflow-hidden rounded-[20px] bg-white p-8 text-left">
                <div className="absolute inset-x-0 top-0 h-1 overflow-hidden">
                  <span
                    data-flow="line"
                    data-flow-delay={0.3 + index * 0.15}
                    className="from-primary-500 to-ns-cyan block h-full w-full origin-left bg-linear-to-r"
                  />
                </div>
                <div className="space-y-3.5">
                  <div className="space-y-11">
                    <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">{step.stepNumber}</p>
                    <span className={`${step.iconClass} text-primary-500 text-[54px]`}> </span>
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-heading-5">{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Process;
