import BrandPage from '@/components/portal/BrandPage';
import HowToPlayGuide130 from './HowToPlayGuide130';
import {pageMetadata} from '../../lib/seo';

export const metadata = pageMetadata({
  path: '/how-to-play',
  title: 'How to Play – Your First Flip',
  description: 'Learn how to capture cards in MemeX Duelverse. Compare touching edges, try a card flip, and play four guided turns with Mex.',
  image: '/memex-flipcards-demo.png',
  imageAlt: 'MemeX Duelverse hex board and game cards',
});
export default function Rules(){return <BrandPage><HowToPlayGuide130/></BrandPage>;}