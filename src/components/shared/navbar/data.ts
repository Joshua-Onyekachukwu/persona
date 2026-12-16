import { site } from '@/config/site';
import { FooterOneData } from '@/interface';
import { MobileMenuGroup } from '../mobile-menu/MobileMenu';

export const mobileMenuData: MobileMenuGroup[] = [
  {
    id: 'menu',
    title: 'Menu',
    submenu: [
      { id: 'how-it-works', label: 'How it works', href: '/#how-it-works' },
      { id: 'integrations', label: 'Integrations', href: '/#integrations' },
      { id: 'guardrails', label: 'Guardrails', href: '/#guardrails' },
      { id: 'faq', label: 'FAQ', href: '/#faq' },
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
  {
    title: 'Legal',
    links: [
      { label: 'Terms', href: '/terms' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Data deletion', href: '/data-deletion' },
    ],
  },
];
