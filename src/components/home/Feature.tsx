import RevealAnimation from '../animation/RevealAnimation';

const features = [
  {
    iconClass: 'ns-shape-35',
    title: 'It learns you',
    description:
      'Persona builds a profile from what you share: your work, your wins and your voice. Each claim keeps a link to its source.',
  },
  {
    iconClass: 'ns-shape-12',
    title: 'It plans the week',
    description:
      'You set the goal. Persona turns it into a small plan with tasks, platforms and a clear reason for each step.',
  },
  {
    iconClass: 'ns-shape-6',
    title: 'It stops at the line',
    description:
      'Every public action waits for you. You see the draft, the target and the rule before anything leaves the system.',
  },
];

const Feature = () => {
  return (
    <section className="dark:bg-background-6 bg-white pt-[80px] pb-[100px] md:pt-[100px] xl:pt-[120px] xl:pb-[140px]">
      <div className="main-container">
        <div className="flex flex-col items-center space-y-[40px] md:space-y-[50px] lg:space-y-[60px]">
          <div className="mx-auto max-w-[680px] space-y-5 text-center">
            <RevealAnimation delay={0.1}>
              <span className="badge badge-green mb-3 md:mb-4">Why Persona</span>
            </RevealAnimation>
            <div className="space-y-3">
              <RevealAnimation delay={0.2}>
                <h2>An agent with a narrow job and a wide memory.</h2>
              </RevealAnimation>
              <RevealAnimation delay={0.3}>
                <p>
                  Most tools help you write one post. Persona keeps the whole picture: who you are, who you want to
                  reach, and what you did last week.
                </p>
              </RevealAnimation>
            </div>
          </div>
          <div className="flex w-full flex-col items-stretch justify-center gap-6 lg:flex-row">
            {features.map((feature, index) => (
              <RevealAnimation key={feature.title} delay={0.4 + index * 0.1} className="flex-1">
                <article className="bg-background-2 dark:bg-background-5 h-full rounded-[20px] p-8 transition-transform duration-500 ease-in-out hover:-translate-y-2">
                  <span className={`${feature.iconClass} text-primary-500 text-[52px]`}> </span>
                  <h3 className="text-heading-5 mt-8 mb-3">{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              </RevealAnimation>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Feature;
