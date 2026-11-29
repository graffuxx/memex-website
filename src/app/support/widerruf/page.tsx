import BrandPage from '@/components/portal/BrandPage';
import SupporterWithdrawal from '@/components/portal/SupporterWithdrawal';
import {OPENED_BOOSTER_POLICY,SUPPORTER_SELLER,shardWithdrawalExample,withdrawalExample,withdrawalNotice} from '../../../../public/game/platform/supporter-withdrawal.mjs';
import './withdrawal.css';

export const metadata={title:'Widerruf für MemeX-Käufe'};

export default async function WithdrawalPage({searchParams}:{searchParams:Promise<{product?:string}>}){
 const shards=(await searchParams).product==='shards';
 const examples=shards?shardWithdrawalExample:withdrawalExample;
 return <BrandPage>
  <section className="portal-section supporter-withdrawal" lang="de">
   <a href={shards?"/shop?category=shards":"/support"}>{shards?"Zurück zum Shard-Shop":"Zurück zu den Supporter-Paketen"}</a>
   <h1>Vertrag widerrufen</h1>
   <SupporterWithdrawal product={shards?"shards":"supporter"}/>
   <h2>Widerrufsbelehrung</h2>
   {withdrawalNotice.map(paragraph=><p key={paragraph}>{paragraph}</p>)}
   <p>{OPENED_BOOSTER_POLICY}</p>
   <p className="withdrawal-provider">
    <strong>{SUPPORTER_SELLER.brand}</strong>{' · '}{SUPPORTER_SELLER.country}
    {' · '}<a href="/impressum">Impressum</a>
   </p>
   <details>
    <summary>Muster-Widerrufsformular</summary>
    {examples.map(line=><p key={line}>{line}</p>)}
   </details>
  </section>
 </BrandPage>;
}
