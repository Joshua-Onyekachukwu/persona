import RevealAnimation from '../animation/RevealAnimation';

const plan = [
  {
    day: 'Mon',
    task: 'Draft a post about leading a platform rewrite',
    status: 'Needs your approval',
    tone: 'bg-ns-yellow-light text-secondary',
  },
  { day: 'Tue', task: 'Find 5 people who work on AI infrastructure', status: 'Done', tone: 'bg-ns-green-light text-secondary' },
  { day: 'Wed', task: 'Follow up with 3 warm contacts', status: 'Draft ready', tone: 'bg-background-3 text-secondary' },
  { day: 'Thu', task: 'Comment on 2 threads in your field', status: 'Needs your approval', tone: 'bg-ns-yellow-light text-secondary' },
];

const memory = [
  'Staff engineer on a payments platform',
  'Writes about reliability and team growth',
  'Goal: advisory work in 2027',
];

const ProductPreview = () => {
  return (
    <div className="px-4 md:px-6 lg:px-8 xl:px-0">
      <RevealAnimation introDelay={420}>
        <figure className="bg-gradient-to-br from-primary-500 to-ns-cyan dark:from-primary-600 dark:to-background-7 rounded-4xl p-2 shadow-3 sm:p-3">
          <div className="bg-white dark:bg-background-6 overflow-hidden rounded-3xl">
            <div className="border-stroke-2 dark:border-stroke-6 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-7">
              <div className="flex items-center gap-2.5">
                <span className="bg-primary-500 size-2.5 rounded-full" />
                <p className="text-tagline-2 text-secondary dark:text-accent font-medium">Persona · weekly plan</p>
              </div>
              <p className="text-tagline-3 text-secondary/60 dark:text-accent/60">Preview</p>
            </div>
            <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-3">
              <div className="space-y-2 lg:col-span-2">
                {plan.map((item) => (
                  <div
                    key={item.task}
                    className="border-stroke-2 dark:border-stroke-6 flex flex-col gap-2 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="bg-background-4 dark:bg-background-9 text-secondary dark:text-accent rounded-full px-2.5 py-1 text-[11px] leading-none font-medium">
                        {item.day}
                      </span>
                      <p className="text-tagline-2 text-secondary dark:text-accent">{item.task}</p>
                    </div>
                    <span className={`text-tagline-3 shrink-0 self-start rounded-full px-3 py-1 sm:self-auto ${item.tone}`}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
              <div className="bg-background-2 dark:bg-background-5 rounded-2xl p-4">
                <p className="text-tagline-3 text-secondary/60 dark:text-accent/60 mb-3 uppercase">What it knows</p>
                <ul className="space-y-3">
                  {memory.map((item) => (
                    <li key={item} className="text-tagline-2 text-secondary dark:text-accent flex gap-2">
                      <span className="bg-primary-500 mt-2 size-1.5 shrink-0 rounded-full" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="text-tagline-3 text-secondary/50 dark:text-accent/50 mt-4">Example data</p>
              </div>
            </div>
          </div>
        </figure>
      </RevealAnimation>
    </div>
  );
};

export default ProductPreview;
