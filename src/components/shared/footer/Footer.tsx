import RevealAnimation from '@/components/animation/RevealAnimation';
import { site } from '@/config/site';
import { FooterOneData } from '@/interface';
import Link from 'next/link';
import { footerData } from '../navbar/data';
import ThemeToggle from '../ThemeToggle';
import FooterDivider from './FooterDivider';
import FooterLeftGradient from './FooterLeftGradient';
import FooterRightGradient from './FooterRightGradient';

const Footer = () => {
  return (
    <footer className="bg-secondary dark:bg-background-8 relative overflow-hidden">
      <FooterRightGradient />
      <FooterLeftGradient />
      <div className="main-container px-5">
        <div className="grid grid-cols-12 justify-between gap-x-0 gap-y-16 pt-16 pb-12 xl:pt-[90px]">
          <div className="col-span-12 xl:col-span-5">
            <RevealAnimation delay={0.3}>
              <div className="max-w-[360px]">
                <div className="flex items-center gap-2">
                  <span className="bg-primary-500 flex size-8 items-center justify-center rounded-full text-sm font-semibold text-white">
                    P
                  </span>
                  <span className="text-heading-6 text-accent font-medium">persona</span>
                </div>
                <p className="text-accent/60 text-tagline-1 mt-4 mb-7 font-normal">
                  An agent that learns your professional story, plans the work, and waits for your approval.
                </p>
                <Link href={site.github} target="_blank" rel="noreferrer" className="footer-link">
                  github.com/Joshua-Onyekachukwu/persona
                </Link>
              </div>
            </RevealAnimation>
          </div>
          <div className="col-span-12 grid grid-cols-12 gap-x-0 gap-y-8 xl:col-span-7">
            {footerData?.map((item: FooterOneData, index: number) => (
              <div key={item.title} className="col-span-12 sm:col-span-6">
                <RevealAnimation delay={0.4 + 0.1 * index}>
                  <div className="space-y-8">
                    <p className="sm:text-heading-6 text-tagline-1 text-primary-50 font-normal">{item.title}</p>
                    <ul className="space-y-3 sm:space-y-5">
                      {item.links.map((link) => {
                        const external = link.href.startsWith('http');
                        return (
                          <li key={link.label}>
                            <Link
                              href={link.href}
                              target={external ? '_blank' : undefined}
                              rel={external ? 'noreferrer' : undefined}
                              className="footer-link">
                              {link.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </RevealAnimation>
              </div>
            ))}
          </div>
        </div>
        <div className="relative pt-[26px] pb-[100px] text-center">
          <FooterDivider />
          <RevealAnimation delay={0.7} offset={10} start="top 105%">
            <p className="text-tagline-1 text-primary-50 font-normal">
              Copyright &copy; {new Date().getFullYear()} Persona. All rights reserved.
            </p>
          </RevealAnimation>
        </div>
      </div>
      <ThemeToggle />
    </footer>
  );
};

Footer.displayName = 'Footer';
export default Footer;
