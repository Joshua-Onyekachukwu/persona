const numbers = [
  {
    value: '0',
    label: 'public actions without your approval',
    body: 'A new brand starts in supervised mode: every public post, reply and comment waits for a recorded decision from you.',
    tag: 'Approval',
  },
  {
    value: '1',
    label: 'plan each week',
    body: 'A short plan with a clear reason for every task. No daily noise.',
    tag: 'Cadence',
  },
  {
    value: '2',
    label: 'platforms, one honest limit',
    body: 'X and LinkedIn only. Where a platform API is closed, Persona keeps the draft and hands it to you.',
    tag: 'Platforms',
  },
  {
    value: '20',
    label: 'clean drafts before automatic mode',
    body: 'Approved model drafts at version 1 with every check passing. Until then, Persona asks.',
    tag: 'Autonomy',
  },
];

const Numbers = () => {
  return (
    <section id="numbers" className="dark:bg-background-6 scroll-mt-28 bg-white py-[100px] lg:py-[130px] xl:py-[160px]">
      <div className="main-container">
        <div className="flex flex-col justify-between gap-10 xl:flex-row xl:items-center xl:gap-16">
          <div className="max-w-[430px] space-y-5 text-center xl:text-left">
            <div data-flow="up">
              <span className="badge badge-green">Numbers</span>
            </div>
            <div className="space-y-3">
              <h2 data-flow="up" data-flow-delay={0.08}>
                Built on a few firm rules.
              </h2>
              <p data-flow="up" data-flow-delay={0.16}>
                These are not growth metrics. They are the limits we chose, and they do not change when a plan grows.
              </p>
            </div>
          </div>

          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            {numbers.map((item, index) => (
              <div
                key={item.label}
                data-flow="scale"
                data-flow-delay={0.1 + index * 0.09}
                className="card-flow bg-background-2 dark:bg-background-5 flex h-full flex-col justify-between gap-8 rounded-2xl p-7">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-heading-1 text-secondary dark:text-accent leading-none font-medium">
                    {item.value}
                  </span>
                  <span className="badge badge-gray-light">{item.tag}</span>
                </div>
                <div>
                  <p className="text-heading-6 text-secondary dark:text-accent">{item.label}</p>
                  <p className="text-tagline-2 text-secondary/60 dark:text-accent/60 mt-2">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Numbers;
