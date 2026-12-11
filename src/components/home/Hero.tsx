import RevealAnimation from '../animation/RevealAnimation';
import LinkButton from '../ui/button/LinkButton';
import { site } from '@/config/site';
import ProductPreview from './ProductPreview';

const Hero = () => {
  return (
    <section className="bg-background-2 dark:bg-background-5 pt-[140px] pb-[60px] md:pt-[170px] xl:pt-[210px]">
      <div className="main-container">
        <div className="space-y-[40px] md:space-y-[50px] lg:space-y-[60px] xl:space-y-[70px]">
          <div className="flex flex-col items-center">
            <RevealAnimation delay={0.1}>
              <span className="badge badge-green mb-3 md:mb-4 lg:mb-5">In development — private beta next</span>
            </RevealAnimation>
            <div className="space-y-4 md:mx-10 lg:mx-0">
              <RevealAnimation delay={0.2}>
                <h1 className="mx-auto max-w-[900px] text-center">
                  Your professional identity, built in the background.
                </h1>
              </RevealAnimation>
              <RevealAnimation delay={0.3}>
                <p className="mx-auto max-w-[620px] text-center">
                  Persona learns your story, sets a weekly plan, and writes the posts, research and follow-ups. You
                  approve what goes out. Every time.
                </p>
              </RevealAnimation>
            </div>
            <ul className="flex w-full flex-col items-center justify-center gap-y-3 pt-8 text-center sm:w-auto sm:flex-row md:gap-x-4 md:pt-10 lg:pt-12 xl:pt-14">
              <RevealAnimation delay={0.4} direction="left" offset={50}>
                <li className="w-full">
                  <LinkButton
                    href={site.github}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary hover:btn-secondary btn-w btn-xl dark:hover:btn-white w-[90%] sm:w-auto">
                    Follow the build
                  </LinkButton>
                </li>
              </RevealAnimation>
              <RevealAnimation delay={0.5} direction="left" offset={50}>
                <li className="w-full">
                  <LinkButton
                    href="#how-it-works"
                    className="btn btn-white hover:btn-primary btn-xl dark:btn-transparent w-[90%] sm:w-auto">
                    See how it works
                  </LinkButton>
                </li>
              </RevealAnimation>
            </ul>
          </div>
          <ProductPreview />
        </div>
      </div>
    </section>
  );
};

export default Hero;
