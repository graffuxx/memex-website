import './globals.css';
import './portal.css';
import type {Metadata} from 'next';
import ModernHeader from '@/components/Layout/ModernHeader';
import LayoutWrapper from '@/components/Layout/LayoutWrapper';
import SiteMex from '@/components/portal/SiteMex';
import SocialBubbleGate114 from '@/components/portal/SocialBubbleGate114';
import {SITE_DESCRIPTION, SITE_NAME, SITE_ORIGIN} from '../lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {default: SITE_NAME, template: `%s · ${SITE_NAME}`},
  description: SITE_DESCRIPTION,
  openGraph: {title: SITE_NAME, description: SITE_DESCRIPTION, images: ['/og-memex.png']},
  icons: {icon: '/memex-favicon.png'},
};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body style={{margin:0,padding:0}}><ModernHeader/><LayoutWrapper><main>{children}</main></LayoutWrapper><SocialBubbleGate114/><SiteMex/></body></html>}