const sellerBrand='TAECTRA';
const sellerProprietor='Jan Ritter';
const sellerCountry='Deutschland';
const sellerAddress=['Collenburger Str. 7','24960 Glücksburg',sellerCountry];

export const SUPPORTER_SELLER = {
 brand:sellerBrand,
 country:sellerCountry,
 proprietor:sellerProprietor,
 name:sellerBrand+', Inh. '+sellerProprietor,
 address:sellerAddress.join(', '),
 addressLines:sellerAddress,
 email:'info@memexduelverse.com'
};

export const SUPPORTER_WITHDRAWAL_PATH = '/support/widerruf';
export const SHARD_WITHDRAWAL_PATH = SUPPORTER_WITHDRAWAL_PATH+'?product=shards';
export const OPENED_BOOSTER_POLICY = 'Für bereits geöffnete Booster gibt es keine freiwillige Rückgabe. Gesetzliche Widerrufs- und Mängelrechte bleiben bestehen.';
export const SUPPORTER_SITE = 'https://www.memexduelverse.com';

export const withdrawalNotice = [
 'Du kannst diesen Vertrag innerhalb von 14 Tagen ab Vertragsschluss ohne Angabe von Gründen widerrufen.',
 'Schicke uns vor Ablauf dieser Frist eine eindeutige Erklärung. Dafür kannst du das Formular „Vertrag widerrufen“ nutzen oder uns per E-Mail oder Brief kontaktieren. Das Muster unten ist freiwillig. Entscheidend ist, dass du deine Erklärung rechtzeitig absendest.',
 'Nach einem wirksamen Widerruf zahlen wir dir die von dir für diesen Vertrag erhaltenen Zahlungen unverzüglich zurück, spätestens 14 Tage nach Eingang des Widerrufs. Wir verwenden dasselbe Zahlungsmittel wie beim Kauf, sofern wir nichts anderes ausdrücklich vereinbaren. Dir entstehen durch die Rückzahlung keine Gebühren.'
];

export const withdrawalExample = [
 'An '+SUPPORTER_SELLER.name+', '+SUPPORTER_SELLER.address+', '+SUPPORTER_SELLER.email,
 'Ich widerrufe den Vertrag über den Kauf des folgenden Supporter-Pakets: …',
 'Bestelldatum und Bestellreferenz: …',
 'Name und Anschrift: …',
 'Datum: …',
 'Unterschrift (bei Versand per Brief): …'
];

export const shardWithdrawalExample=withdrawalExample.map(line=>line.replace('des folgenden Supporter-Pakets','der folgenden Shards'));
export function withdrawalNoticeText(shards=false){
 return ['Widerrufsbelehrung',...withdrawalNotice,
  'Kontakt: '+SUPPORTER_SELLER.name+', '+SUPPORTER_SELLER.address+', '+SUPPORTER_SELLER.email,
  'Vertrag widerrufen: '+SUPPORTER_SITE+(shards?SHARD_WITHDRAWAL_PATH:SUPPORTER_WITHDRAWAL_PATH),
  'Muster-Widerrufsformular',...(shards?shardWithdrawalExample:withdrawalExample),OPENED_BOOSTER_POLICY].join('\n\n');
}
