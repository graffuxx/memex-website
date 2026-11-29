export const SUPPORTER_SELLER = {
 name:'AI.on Solutions, Inh. Jan Ritter',
 address:'Collenburger Str. 7, 24960 Glücksburg, Deutschland',
 email:'info@memexduelverse.com'
};

export const SUPPORTER_WITHDRAWAL_PATH = '/support/widerruf';
export const SUPPORTER_SITE = 'https://www.memexduelverse.com';

export const withdrawalNotice = [
 'Du kannst diesen Vertrag innerhalb von 14 Tagen ab Vertragsschluss ohne Angabe von Gründen widerrufen.',
 'Schicke uns vor Ablauf dieser Frist eine eindeutige Erklärung. Dafür kannst du auf der Supporter-Seite „Vertrag widerrufen“ wählen oder uns per E-Mail oder Brief kontaktieren. Das Muster unten ist freiwillig. Entscheidend ist, dass du deine Erklärung rechtzeitig absendest.',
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

export function withdrawalNoticeText(){
 return ['Widerrufsbelehrung',...withdrawalNotice,
  'Kontakt: '+SUPPORTER_SELLER.name+', '+SUPPORTER_SELLER.address+', '+SUPPORTER_SELLER.email,
  'Vertrag widerrufen: '+SUPPORTER_SITE+SUPPORTER_WITHDRAWAL_PATH,
  'Muster-Widerrufsformular',...withdrawalExample].join('\n\n');
}
