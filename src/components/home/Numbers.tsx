import RevealAnimation from '../animation/RevealAnimation';

const numbers = [
  {
    value: '0',
    label: 'public actions without your approval',
    body: 'Every post, reply and follow waits for a recorded decision.',
    icon: 'ns-shape-47',
  },
  {
    value: '3',
    label: 'platforms at launch',
    body: 'X, LinkedIn and GitHub. Each one has its own limits and its own record.',
    icon: 'ns-shape-12',
  },
  {
    value: '1',
    label: 'plan each week',
    body: 'A small plan with a clear reason for every task. No noise, no daily chaos.',
    icon: 'ns-shape-6',
  },
];

const Numbers = () => {
  return (
    <section id="numbers" className="dark:bg-background-6 scroll-mt-28 bg-white py-[100px] lg:py-[130px] xl:py-[160px]">
      <div className="main-container">
        <div className="flex flex-col justify-between gap-10 xl:flex-row xl:gap-16">
          <div className="max-w-[430px] space-y-5 text-center xl:text-left">
            <RevealAnimation delay={0.1}>
              <span className="badge badge-green">Numbers</span>
            </RevealAnimation>
            <div className="space-y-3">
              <RevealAnimation delay={0.2}>
                <h2>Built on a few firm rules.</h2>
              </RevealAnimation>
              <RevealAnimation delay={0.3}>
                <p>
                  These are not growth metrics. They are the limits we chose, and they do not change when a plan
                  grows.
                </p>
              </RevealAnimation>
            </div>
          </div>

          <div className="grid flex-1 gap-4 sm:grid-cols-3">
            {numbers.map((item, index) => (
              <RevealAnimation key={item.label} delay={0.4 + index * 0.1} className="h-full">
                <div className="bg-background-2 dark:bg-background-5 flex h-full flex-col justify-between gap-8 rounded-2xl p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-heading-2 text-secondary dark:text-accent leading-none font-medium">
                      {item.value}
                    </span>
                    <span className={`${item.icon} text-primary-500 text-[40px]`}> </span>
                  </div>
                  <div>
                    <p className="text-heading-6 text-secondary dark:text-accent">{item.label}</p>
                    <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-2">{item.body}</p>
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

export default Numbers;
