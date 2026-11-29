import BrandPage from '@/components/portal/BrandPage';
import SupporterWithdrawal from '@/components/portal/SupporterWithdrawal';
import {SUPPORTER_SELLER,withdrawalExample,withdrawalNotice} from '../../../../public/game/platform/supporter-withdrawal.mjs';
import './withdrawal.css';

export const metadata={title:'Widerruf für Supporter-Pakete'};

export default function WithdrawalPage(){
 return <BrandPage>
  <section className="portal-section supporter-withdrawal" lang="de">
   <a href="/support">Zurück zu den Supporter-Paketen</a>
   <h1>Vertrag widerrufen</h1>
   <SupporterWithdrawal/>
   <h2>Widerrufsbelehrung</h2>
   {withdrawalNotice.map(paragraph=><p key={paragraph}>{paragraph}</p>)}
   <address>
    {SUPPORTER_SELLER.name}<br/>
    {SUPPORTER_SELLER.address}<br/>
    <a href={'mailto:'+SUPPORTER_SELLER.email}>{SUPPORTER_SELLER.email}</a>
   </address>
   <details>
    <summary>Muster-Widerrufsformular</summary>
    {withdrawalExample.map(line=><p key={line}>{line}</p>)}
   </details>
  </section>
 </BrandPage>;
}
