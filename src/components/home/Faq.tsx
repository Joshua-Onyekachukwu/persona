import RevealAnimation from '../animation/RevealAnimation';
import FaqAccordion from './FaqAccordion';

const Faq = () => {
  return (
    <section id="faq" className="dark:bg-background-5 scroll-mt-28 py-[100px] lg:py-[130px] xl:py-[160px]" aria-label="Frequently Asked Questions">
      <div className="main-container">
        <div className="mx-auto flex max-w-[760px] flex-col items-center gap-10">
          <div className="space-y-5 text-center">
            <RevealAnimation delay={0.1}>
              <span className="badge badge-green uppercase">FAQ</span>
            </RevealAnimation>
            <RevealAnimation delay={0.2}>
              <h2>Questions, answered plainly.</h2>
            </RevealAnimation>
          </div>
          <div className="w-full">
            <FaqAccordion />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Faq;
