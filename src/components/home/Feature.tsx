import featureArt from '@public/images/persona/feature-art.jpg';
import Image from 'next/image';
import RevealAnimation from '../animation/RevealAnimation';

const memory = ['Payments platform, 6 years', 'Led a migration of 2M accounts', 'Writes in short, plain sentences'];
const plan = [
  { day: 'Mon', task: 'Post about the rewrite', state: 'Draft ready' },
  { day: 'Wed', task: 'Reply to 2 threads', state: 'Needs approval' },
  { day: 'Fri', task: 'Follow up with 3 people', state: 'Queued' },
];

const Feature = () => {
  return (
    <section
      id="features"
      className="dark:bg-background-6 scroll-mt-28 bg-white pt-[80px] pb-[100px] md:pt-[100px] xl:pt-[140px] xl:pb-[140px]">
      <div className="main-container">
        <div className="space-y-[40px] md:space-y-[50px] lg:space-y-[60px]">
          <div className="mx-auto max-w-[660px] space-y-5 text-center">
            <RevealAnimation delay={0.1}>
              <span className="badge badge-green mb-3 md:mb-4">Features</span>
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

          <div className="flex flex-col items-stretch justify-center gap-6 xl:flex-row">
            <RevealAnimation delay={0.4} className="xl:flex-1">
              <article className="bg-background-3 dark:bg-background-5 relative flex h-full min-h-[500px] flex-col overflow-hidden rounded-[20px] p-6">
                <div className="space-y-4">
                  <h3 className="text-heading-5">It learns your story</h3>
                  <p>
                    Persona builds a profile from what you share. Each claim keeps a link to its source, and only
                    accepted claims shape the work.
                  </p>
                </div>
                <div className="mt-8 flex flex-1 items-center">
                  <div className="w-full overflow-hidden rounded-2xl bg-white shadow-2 dark:bg-background-8">
                    <div className="relative h-[120px] w-full">
                      <Image src={featureArt} alt="Abstract artwork" fill className="object-cover" sizes="360px" />
                    </div>
                    <ul className="space-y-2 p-4">
                      {memory.map((item) => (
                        <li key={item} className="text-tagline-3 text-secondary dark:text-accent flex items-start gap-2">
                          <span className="bg-primary-500 mt-1.5 size-1.5 shrink-0 rounded-full" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            </RevealAnimation>

            <RevealAnimation delay={0.5} className="xl:flex-1">
              <article className="bg-ns-green flex h-full min-h-[500px] flex-col overflow-hidden rounded-[20px] p-6">
                <div className="space-y-4">
                  <h3 className="text-heading-5 text-secondary">It plans the week</h3>
                  <p className="text-secondary/70">
                    You set the goal. Persona turns it into a small plan with tasks, platforms and a clear reason for
                    each step.
                  </p>
                </div>
                <div className="mt-8 flex flex-1 items-center">
                  <div className="bg-secondary w-full space-y-4 rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-accent text-heading-6">This week</p>
                      <p className="text-tagline-3 text-accent/60">3 tasks</p>
                    </div>
                    <div className="flex items-end gap-3">
                      {[64, 96, 40, 120, 72, 140, 52].map((height, index) => (
                        <div
                          key={index}
                          className="bg-ns-green w-3 rounded-t-full"
                          style={{ height: `${height}px` }}
                        />
                      ))}
                    </div>
                    <ul className="space-y-2">
                      {plan.map((item) => (
                        <li key={item.task} className="flex items-center justify-between gap-2">
                          <span className="text-tagline-3 text-accent/80">{item.task}</span>
                          <span className="text-tagline-3 text-ns-green">{item.state}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            </RevealAnimation>

            <RevealAnimation delay={0.6} className="xl:flex-1">
              <article className="bg-background-3 dark:bg-background-5 relative flex h-full min-h-[500px] flex-col overflow-hidden rounded-[20px] p-6">
                <div className="space-y-4">
                  <h3 className="text-heading-5">It stops at the line</h3>
                  <p>
                    Every public action waits for you. You see the draft, the target and the rule before anything
                    leaves the system.
                  </p>
                </div>
                <div className="mt-8 flex flex-1 items-center">
                  <div className="dark:bg-background-8 w-full space-y-3 rounded-2xl bg-white p-5 shadow-2">
                    <div className="flex items-center justify-between">
                      <p className="text-tagline-2 text-secondary dark:text-accent font-medium">Post for approval</p>
                      <span className="badge badge-yellow">Waiting</span>
                    </div>
                    <p className="text-tagline-3 text-secondary/60 dark:text-accent/60">
                      “The rewrite cut payment failures by half. Here is what we changed and why.”
                    </p>
                    <div className="flex gap-2 pt-1">
                      <span className="bg-secondary text-tagline-3 text-accent rounded-full px-3 py-1.5">
                        Approve
                      </span>
                      <span className="text-tagline-3 text-secondary dark:text-accent border-stroke-3 dark:border-stroke-7 rounded-full border px-3 py-1.5">
                        Edit
                      </span>
                    </div>
                    <p className="text-tagline-3 text-secondary/40 dark:text-accent/40">
                      Example draft. Nothing is published.
                    </p>
                  </div>
                </div>
              </article>
            </RevealAnimation>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Feature;
