import { site } from '@/config/site';
import type { Metadata } from 'next';

export const DEFAULT_URL = site.url;
export const DEFAULT_TITLE = 'Persona — Your professional identity, built in the background';
export const DEFAULT_DESCRIPTION = site.description;

const defaultMetadata: Metadata = {
  metadataBase: new URL(DEFAULT_URL),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  applicationName: site.name,
  openGraph: {
    type: 'website',
    siteName: site.name,
    url: DEFAULT_URL,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
};

const generateMetadata = (title?: string, description?: string, canonicalUrl?: string): Metadata => {
  return {
    ...defaultMetadata,
    title: title ?? defaultMetadata.title,
    description: description ?? defaultMetadata.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      ...defaultMetadata.openGraph,
      title: title ?? defaultMetadata.openGraph?.title,
      description: description ?? defaultMetadata.openGraph?.description,
      url: canonicalUrl ?? defaultMetadata.openGraph?.url,
    },
    twitter: {
      ...defaultMetadata.twitter,
      title: title ?? defaultMetadata.twitter?.title,
      description: description ?? defaultMetadata.twitter?.description,
    },
  };
};

export { defaultMetadata, generateMetadata };
