import PlayArena from '@/components/portal/PlayArena';

import {pageMetadata} from '../../lib/seo';

export const metadata = pageMetadata({
  path: '/play',
  title: 'Play Free in Your Browser',
  description: 'Start a MemeX Duelverse card duel in your browser or play four guided turns in the tutorial with Mex.',
});

export default function Play() {
  return <PlayArena />;
}