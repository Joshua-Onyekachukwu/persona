import Image from 'next/image';
import faqArt from '@public/images/ns-img-494.png';
import RevealAnimation from '../animation/RevealAnimation';
import FaqAccordion from './FaqAccordion';

const Faq = () => {
  return (
    <section
      id="faq"
      className="dark:bg-background-6 scroll-mt-28 bg-white py-[100px] lg:py-[130px] xl:py-[160px]"
      aria-label="Frequently Asked Questions">
      <div className="main-container">
        <div className="mx-auto flex w-full max-w-[1040px] flex-col items-center justify-center gap-12 lg:flex-row lg:items-center lg:gap-16">
          <div className="w-full space-y-10 text-center lg:max-w-[540px] lg:flex-1 lg:text-left">
            <div className="space-y-5">
              <RevealAnimation delay={0.1}>
                <span className="badge badge-green uppercase">FAQ</span>
              </RevealAnimation>
              <RevealAnimation delay={0.2}>
                <h2>Questions, answered plainly.</h2>
              </RevealAnimation>
            </div>
            <div className="text-left">
              <FaqAccordion />
            </div>
          </div>

          <RevealAnimation delay={0.5}>
            <figure className="bg-gradient-to-b from-primary-100 via-background-2 to-ns-cyan/40 dark:from-background-7 dark:via-background-5 dark:to-primary-800/40 relative mx-auto flex aspect-[3/4] w-full max-w-[380px] items-center justify-center overflow-hidden rounded-[28px] p-5 lg:mx-0 lg:max-w-[340px]">
              <Image
                src={faqArt}
                alt="Abstract artwork in green and cyan"
                className="h-full w-full rounded-[20px] object-cover"
                sizes="(max-width: 1024px) 100vw, 340px"
              />
            </figure>
          </RevealAnimation>
        </div>
      </div>
    </section>
  );
};

export default Faq;
