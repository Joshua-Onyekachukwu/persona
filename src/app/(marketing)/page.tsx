import CTA from '@/components/shared/cta/CTA';
import Faq from '@/components/home/Faq';
import Feature from '@/components/home/Feature';
import Guardrails from '@/components/home/Guardrails';
import Hero from '@/components/home/Hero';
import Integration from '@/components/home/Integration';
import Numbers from '@/components/home/Numbers';
import Process from '@/components/home/Process';
import { defaultMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';

export const metadata: Metadata = {
  ...defaultMetadata,
  title: 'Persona — Your professional identity, built in the background',
};

const page = () => {
  return (
    <main className="bg-background-2 dark:bg-background-5">
      <Hero />
      <Feature />
      <Process />
      <Integration />
      <Numbers />
      <Guardrails />
      <Faq />
      <CTA
        className="dark:bg-background-6 border-stroke-2 dark:border-stroke-6 border-t bg-white py-[50px] md:py-[70px] lg:py-[85px] xl:py-[100px]"
        ctaHeading="Your next week starts here."
        description="Create a brand, finish your profile and save your strategy. Persona turns the saved goals into a weekly plan you approve, task by task."
        primaryHref="/signup"
        primaryLabel="Create your brand"
        secondaryHref="/login"
        secondaryLabel="Sign in"
      />
    </main>
  );
};

export default page;
