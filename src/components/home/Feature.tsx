import Image from 'next/image';
import featureArt from '@public/images/persona/feature-art.jpg';

const memory = ['Payments platform, 6 years', 'Led a migration of 2M accounts', 'Writes in short, plain sentences'];
const plan = [
  {
    day: 'Mon',
    task: 'Post about the rewrite',
    reason: 'Backs your goal: advisory work in 2027',
    state: 'Draft ready',
  },
  {
    day: 'Wed',
    task: 'Reply to 2 threads',
    reason: 'Your readers follow reliability threads',
    state: 'Needs approval',
  },
  {
    day: 'Fri',
    task: 'Follow up with 3 people',
    reason: 'Warm contacts from last week',
    state: 'Queued',
  },
];

const Feature = () => {
  return (
    <section
      id="features"
      className="dark:bg-background-6 scroll-mt-28 bg-white pt-[80px] pb-[100px] md:pt-[100px] xl:pt-[140px] xl:pb-[140px]">
      <div className="main-container">
        <div className="space-y-[40px] md:space-y-[50px] lg:space-y-[60px]">
          <div className="mx-auto max-w-[700px] space-y-5 text-center">
            <div data-flow="up">
              <span className="badge badge-green mb-3 md:mb-4">Features</span>
            </div>
            <div className="space-y-3">
              <h2 data-flow="up" data-flow-delay={0.08}>
                The work behind the post is already done.
              </h2>
              <p data-flow="up" data-flow-delay={0.16}>
                Your story, your reader and your week live in one place. Every post starts from what is true, not from a
                blank page.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-stretch justify-center gap-6 xl:flex-row">
            <article
              data-flow="scale"
              data-flow-delay={0.1}
              className="card-flow bg-background-3 dark:bg-background-5 relative flex h-full min-h-[500px] flex-col overflow-hidden rounded-[20px] p-6 xl:flex-1">
              <div className="space-y-4">
                <h3 className="text-heading-5">Your story, with its sources</h3>
                <p>
                  Roles, projects and wins arrive with a link to where they came from. Only the claims you accept shape
                  the work.
                </p>
              </div>
              <div className="mt-8 flex flex-1 items-center">
                <div className="w-full overflow-hidden rounded-2xl bg-white shadow-2 dark:bg-background-8">
                  <div className="relative h-[120px] w-full">
                    <Image src={featureArt} alt="Abstract artwork" fill className="object-cover" sizes="360px" />
                  </div>
                  <ul className="space-y-2 p-4">
                    {memory.map((item) => (
                      <li
                        key={item}
                        className="text-tagline-3 text-secondary dark:text-accent flex items-start gap-2">
                        <span className="bg-primary-500 mt-1.5 size-1.5 shrink-0 rounded-full" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="text-tagline-3 text-secondary/40 dark:text-accent/40 px-4 pb-4">Example profile</p>
                </div>
              </div>
            </article>

            <article
              data-flow="scale"
              data-flow-delay={0.22}
              className="card-flow bg-ns-green flex h-full min-h-[500px] flex-col overflow-hidden rounded-[20px] p-6 xl:flex-1">
              <div className="space-y-4">
                <h3 className="text-heading-5 text-secondary">A week with a reason</h3>
                <p className="text-secondary/70">
                  You set the goal. Persona turns it into a short plan, and each task says why it belongs in your week.
                </p>
              </div>
              <div className="mt-8 flex flex-1 items-center">
                <div className="bg-secondary w-full space-y-4 rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-accent text-heading-6">This week</p>
                    <p className="text-tagline-3 text-accent/60">3 tasks</p>
                  </div>
                  <ul className="space-y-3">
                    {plan.map((item) => (
                      <li key={item.task} className="border-accent/10 border-b pb-3 last:border-b-0 last:pb-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="bg-accent/10 text-tagline-3 text-accent/70 rounded-full px-2 py-0.5 leading-none">
                            {item.day}
                          </span>
                          <span className="text-tagline-3 text-accent font-medium">{item.task}</span>
                          <span className="text-tagline-3 text-ns-green ml-auto shrink-0">{item.state}</span>
                        </div>
                        <p className="text-tagline-3 text-accent/50 mt-1.5">{item.reason}</p>
                      </li>
                    ))}
                  </ul>
                  <p className="text-tagline-3 text-accent/40">Example plan</p>
                </div>
              </div>
            </article>

            <article
              data-flow="scale"
              data-flow-delay={0.34}
              className="card-flow bg-background-3 dark:bg-background-5 relative flex h-full min-h-[500px] flex-col overflow-hidden rounded-[20px] p-6 xl:flex-1">
              <div className="space-y-4">
                <h3 className="text-heading-5">The last word stays yours</h3>
                <p>
                  Every public step waits for your decision. The record keeps what you approved, what you changed and
                  what you rejected.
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
                    <span className="bg-secondary text-tagline-3 text-accent rounded-full px-3 py-1.5">Approve</span>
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
          </div>
        </div>
      </div>
    </section>
  );
};

export default Feature;
