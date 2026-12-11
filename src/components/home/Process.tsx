import RevealAnimation from '../animation/RevealAnimation';

const steps = [
  {
    stepNumber: 'Step 1',
    iconClass: 'ns-shape-35',
    title: 'Connect an account',
    description:
      'Link X, LinkedIn or GitHub. Scopes stay as small as the platform allows. Each brand keeps its own records and its own history.',
  },
  {
    stepNumber: 'Step 2',
    iconClass: 'ns-shape-12',
    title: 'Set the goal',
    description:
      'Add your story, your audience and the result you want. Persona asks for the missing facts instead of making them up.',
  },
  {
    stepNumber: 'Step 3',
    iconClass: 'ns-shape-6',
    title: 'Approve the week',
    description:
      'Persona proposes tasks with drafts. You approve, edit or reject each one. The next plan uses your choices.',
  },
];

const Process = () => {
  return (
    <section id="how-it-works" className="dark:bg-background-5 scroll-mt-28 py-[100px] lg:py-[130px] xl:py-[160px]">
      <div className="main-container">
        <div className="space-y-[50px] xl:space-y-[70px]">
          <div className="mx-auto w-full max-w-[736px] space-y-5 text-center">
            <RevealAnimation delay={0.1}>
              <span className="badge badge-green">How it works</span>
            </RevealAnimation>
            <div className="space-y-3">
              <RevealAnimation delay={0.2}>
                <h2>Three steps, then it runs.</h2>
              </RevealAnimation>
              <RevealAnimation delay={0.3}>
                <p>Set it up once. After that, the agent works on a schedule and reports back.</p>
              </RevealAnimation>
            </div>
          </div>
          <div className="flex flex-wrap items-stretch justify-center gap-4" role="list">
            {steps.map((step, index) => (
              <RevealAnimation key={step.stepNumber} delay={0.4 + index * 0.1}>
                <div
                  className="dark:bg-background-6 h-full w-full max-w-[403px] space-y-3.5 rounded-[20px] bg-white p-8 text-left"
                  role="listitem">
                  <div className="space-y-11">
                    <p className="text-tagline-2 text-secondary/60 dark:text-accent/60">{step.stepNumber}</p>
                    <span className={`${step.iconClass} text-primary-500 text-[54px]`}> </span>
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-heading-5">{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </div>
              </RevealAnimation>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Process;
