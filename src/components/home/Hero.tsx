import RevealAnimation from '../animation/RevealAnimation';
import LinkButton from '../ui/button/LinkButton';
import ProductPreview from './ProductPreview';

const Hero = () => {
  return (
    <section className="bg-background-2 dark:bg-background-5 pt-[140px] pb-[60px] md:pt-[170px] xl:pt-[210px]">
      <div className="main-container">
        <div className="space-y-[40px] md:space-y-[50px] lg:space-y-[60px] xl:space-y-[70px]">
          <div className="flex flex-col items-center">
            <RevealAnimation introDelay={0}>
              <span className="badge badge-green mb-3 md:mb-4 lg:mb-5">Start with a profile and one goal</span>
            </RevealAnimation>
            <div className="space-y-4 md:mx-10 lg:mx-0">
              <RevealAnimation introDelay={80}>
                <h1 className="mx-auto max-w-[900px] text-center">
                  Your professional identity, built in the background.
                </h1>
              </RevealAnimation>
              <RevealAnimation introDelay={170}>
                <p className="mx-auto max-w-[620px] text-center">
                  Persona keeps your story in one place and turns your saved goal into a weekly plan. Every draft waits
                  for your approval, so you decide what goes out.
                </p>
              </RevealAnimation>
            </div>
            <ul className="flex w-full flex-col items-center justify-center gap-y-3 pt-8 text-center sm:w-auto sm:flex-row md:gap-x-4 md:pt-10 lg:pt-12 xl:pt-14">
              <RevealAnimation introDelay={260}>
                <li className="w-full">
                  <LinkButton
                    href="/signup"
                    className="btn btn-primary hover:btn-secondary btn-w btn-xl dark:hover:btn-white w-[90%] sm:w-auto">
                    Start your first week
                  </LinkButton>
                </li>
              </RevealAnimation>
              <RevealAnimation introDelay={330}>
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
