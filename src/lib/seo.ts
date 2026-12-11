import type {Metadata} from 'next';

export const SITE_ORIGIN = 'https://www.memexduelverse.com';
export const SITE_NAME = 'MemeX Duelverse';
export const SITE_DESCRIPTION = 'A free tactical browser card game. Place meme cards on a hex board, beat a touching edge, and capture your opponent’s card.';
export const TUTORIAL_PATH = '/play?mode=tutorial';
export const INDEXABLE_PATHS = ['/', '/how-to-play', '/play', '/news'] as const;

export function pageMetadata({path, title, description, image = '/og-memex.png', imageAlt = SITE_NAME}: {
  path: typeof INDEXABLE_PATHS[number];
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
}): Metadata {
  const url = new URL(path, SITE_ORIGIN).href;
  const socialTitle = path === '/' ? title : `${title} · ${SITE_NAME}`;
  const images = [{url: new URL(image, SITE_ORIGIN).href, alt: imageAlt}];
  return {
    title: path === '/' ? {absolute: title} : title,
    description,
    alternates: {canonical: url},
    openGraph: {type: 'website', siteName: SITE_NAME, url, title: socialTitle, description, images},
    twitter: {card: 'summary_large_image', title: socialTitle, description, images},
  };
}
