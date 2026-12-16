import type {Metadata} from 'next';
import {SITE_NAME, SITE_ORIGIN} from '@/lib/seo';
import {firstFlipBonusConfig} from '@/lib/firstFlipBonus';
import FirstFlipChallenge from './FirstFlipChallenge';

const path = '/challenge/first-flip';
const title = 'First Flip Challenge';
const description = 'Down 5–6? Place one card and see whether you can take the lead in this free MemeX Duelverse browser challenge.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {canonical: path},
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    url: new URL(path, SITE_ORIGIN).href,
    title: `${title} · ${SITE_NAME}`,
    description,
    images: ['/og-memex.png'],
  },
};

export default function FirstFlipChallengePage() {
  return <FirstFlipChallenge bonusEnabled={Boolean(firstFlipBonusConfig())} />;
}
