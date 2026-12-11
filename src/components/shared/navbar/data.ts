import { site } from '@/config/site';
import { FooterOneData } from '@/interface';
import { MobileMenuGroup } from '../mobile-menu/MobileMenu';

export const mobileMenuData: MobileMenuGroup[] = [
  {
    id: 'menu',
    title: 'Menu',
    submenu: [
      { id: 'how-it-works', label: 'How it works', href: '/#how-it-works' },
      { id: 'guardrails', label: 'Guardrails', href: '/#guardrails' },
      { id: 'faq', label: 'FAQ', href: '/#faq' },
      { id: 'github', label: 'GitHub', href: site.github },
    ],
  },
];

export const footerData: FooterOneData[] = [
  {
    title: 'Product',
    links: [
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'Guardrails', href: '/#guardrails' },
      { label: 'FAQ', href: '/#faq' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'Source code', href: site.github },
      { label: 'Documentation', href: site.docs },
      { label: 'Product plan', href: `${site.docs}/product-plan.md` },
      { label: 'Roadmap', href: `${site.docs}/roadmap.md` },
    ],
  },
];
