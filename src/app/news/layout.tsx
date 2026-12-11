import type {ReactNode} from 'react';
import {pageMetadata} from '../../lib/seo';

export const metadata = pageMetadata({
  path: '/news',
  title: 'Game News and Updates',
  description: 'News from the Duelverse: new cards, gameplay updates and changes to the browser alpha.',
});

export default function NewsLayout({children}: {children: ReactNode}) {
  return children;
}
