import Image from 'next/image';
import heroArt from '@public/images/persona/hero-art.jpg';
import RevealAnimation from '../animation/RevealAnimation';

const HeroVisual = () => {
  return (
    <div className="px-4 md:px-6 lg:px-8 xl:px-0">
      <RevealAnimation introDelay={420}>
        <figure className="mx-auto max-w-[1120px]">
          <div className="from-primary-500 to-ns-cyan dark:from-primary-600 dark:to-background-7 rounded-4xl shadow-3 bg-linear-to-br p-2 sm:p-3">
            <div className="dark:bg-background-6 overflow-hidden rounded-3xl bg-white">
              <div className="relative aspect-[185/100] overflow-hidden">
                <Image
                  src={heroArt}
                  alt="Abstract artwork of glass shapes linked by one flowing line"
                  fill
                  priority
                  sizes="(max-width: 1200px) 100vw, 1120px"
                  className="object-cover"
                  data-flow="parallax"
                />
              </div>
            </div>
          </div>
        </figure>
      </RevealAnimation>
    </div>
  );
};

export default HeroVisual;
