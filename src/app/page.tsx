import HeroSection from '@/components/HeroSection';
import {pageMetadata, SITE_DESCRIPTION, SITE_NAME, SITE_ORIGIN} from '../lib/seo';

export const metadata = pageMetadata({
  path: '/',
  title: 'MemeX Duelverse – Free Browser Card Game',
  description: SITE_DESCRIPTION,
});

const gameData = {
  '@context': 'https://schema.org',
  '@type': 'VideoGame',
  name: SITE_NAME,
  url: new URL('/', SITE_ORIGIN).href,
  description: SITE_DESCRIPTION,
  image: new URL('/og-memex.png', SITE_ORIGIN).href,
  genre: ['Strategy', 'Card game'],
  gamePlatform: 'Web browser',
  isAccessibleForFree: true,
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(gameData).replace(/</g, '\\u003c')}} />
      <HeroSection />
    </>
  );
}
