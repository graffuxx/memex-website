import BrandPage from '@/components/portal/BrandPage';
import {SUPPORTER_SELLER} from '../../../public/game/platform/supporter-withdrawal.mjs';
import './impressum.css';

export const metadata={title:'Impressum',description:'Anbieter und Kontakt für MemeX Duelverse.'};

export default function Impressum(){
  return <BrandPage video="/memex-accountlogin.mp4">
    <section className="portal-section top-space imprint82" lang="de" aria-labelledby="imprint-title">
      <div className="imprint-card82">
        <span className="imprint-eyebrow82">MemeX Duelverse</span>
        <h1 id="imprint-title">Impressum</h1>
        <h2>Anbieter</h2>
        <address>
          <strong>{SUPPORTER_SELLER.brand}</strong><br/>
          Inh. {SUPPORTER_SELLER.proprietor}
          {SUPPORTER_SELLER.addressLines.map(line=><div key={line}>{line}</div>)}
        </address>
        <h2>Kontakt</h2>
        <a href={'mailto:'+SUPPORTER_SELLER.email}>{SUPPORTER_SELLER.email}</a>
        <div className="imprint-actions82"><a href="/">Zur Startseite</a></div>
      </div>
    </section>
  </BrandPage>;
}
