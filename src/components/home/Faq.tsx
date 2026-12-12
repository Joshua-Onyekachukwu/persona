import faqArt from '@public/images/persona/faq-art.jpg';
import Image from 'next/image';
import RevealAnimation from '../animation/RevealAnimation';
import FaqAccordion from './FaqAccordion';

const Faq = () => {
  return (
    <section
      id="faq"
      className="dark:bg-background-6 scroll-mt-28 bg-white py-[100px] lg:py-[130px] xl:py-[160px]"
      aria-label="Frequently Asked Questions">
      <div className="main-container">
        <div className="flex flex-col items-center justify-between gap-12 lg:flex-row lg:gap-10">
          <div className="space-y-10 text-center lg:max-w-[540px] lg:text-left">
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
            <figure className="relative w-full max-w-[520px] overflow-hidden rounded-[28px]">
              <Image
                src={faqArt}
                alt="Abstract artwork in violet and cyan"
                className="h-auto w-full object-cover"
                sizes="(max-width: 1024px) 100vw, 520px"
              />
              <figcaption className="bg-secondary/80 text-tagline-3 absolute bottom-4 left-4 rounded-full px-3 py-1.5 text-white">
                Artwork, not a product screenshot
              </figcaption>
            </figure>
          </RevealAnimation>
        </div>
      </div>
    </section>
  );
};

export default Faq;
