import RevealAnimation from '@/components/animation/RevealAnimation';
import LinkButton from '@/components/ui/button/LinkButton';
import { site } from '@/config/site';
import { cn } from '@/utils/cn';

interface CTAProps {
  className?: string;
  ctaHeading?: string;
  description?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

const CTA = ({
  className,
  ctaHeading,
  description,
  primaryHref = site.github,
  primaryLabel = 'Open GitHub',
  secondaryHref = site.docs,
  secondaryLabel = 'Read the docs',
}: CTAProps) => {
  return (
    <section className={cn('py-[50px] md:py-20 lg:py-28', className)} aria-label="cta section">
      <div className="main-container">
        <div className="flex flex-col items-center justify-between gap-10 xl:flex-row">
          <div className="max-w-[680px] space-y-4 text-center xl:text-left">
            <RevealAnimation delay={0.2}>
              <h2 className="text-heading-4 md:text-heading-3">{ctaHeading}</h2>
            </RevealAnimation>
            <RevealAnimation delay={0.3}>
              <p>{description}</p>
            </RevealAnimation>
          </div>
          <RevealAnimation delay={0.4}>
            <div className="flex flex-col gap-3 sm:flex-row">
              <LinkButton
                href={primaryHref}
                className="btn btn-primary btn-lg hover:btn-secondary dark:hover:btn-white">
                {primaryLabel}
              </LinkButton>
              <LinkButton
                href={secondaryHref}
                className="btn btn-white btn-lg hover:btn-primary dark:btn-transparent">
                {secondaryLabel}
              </LinkButton>
            </div>
          </RevealAnimation>
        </div>
      </div>
    </section>
  );
};

export default CTA;
