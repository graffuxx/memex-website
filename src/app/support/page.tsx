import BrandPage from '@/components/portal/BrandPage';
import SupporterPacks from '@/components/portal/SupporterPacks';

export const dynamic='force-dynamic';

export const metadata={title:'Support the Duelverse'};

export default function SupportPage(){
  const sandboxCheckout=process.env.DV_SUPPORTER_SANDBOX_ENABLED==='true';
  const liveCheckout=process.env.DV_SUPPORTER_PAYMENT_MODE==='live';
  return <BrandPage><SupporterPacks sandboxCheckout={sandboxCheckout} liveCheckout={liveCheckout}/></BrandPage>;
}
